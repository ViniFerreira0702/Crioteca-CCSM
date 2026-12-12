-- Crioteca · atualização 2: casas de vegetação (estufas) e plantas
-- Rode uma vez no Supabase: SQL Editor > New query > cole tudo > Run. Não apaga nada.
-- 1) cria a tabela de plantas (mesmas regras de acesso das amostras)
-- 2) o histórico passa a registrar plantas ("Criou a planta ...")
-- 3) liga o tempo real para plantas
-- 4) cria o armazenamento privado de fotos das plantas (só quem tem acesso aprovado vê)
-- 5) cria a "Estufa 4" com duas bancadas de 2 linhas × 38 vasos (dá para mudar no app)

create table if not exists public.plants (
  id text primary key,
  data jsonb not null,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid, updated_at timestamptz not null default now()
);
drop trigger if exists stamp on public.plants;
create trigger stamp before insert or update on public.plants for each row execute function public.stamp();
alter table public.plants enable row level security;
drop policy if exists "aprovados leem" on public.plants;
create policy "aprovados leem" on public.plants for select to authenticated using (public.is_approved());
drop policy if exists "aprovados escrevem" on public.plants;
create policy "aprovados escrevem" on public.plants for insert to authenticated with check (public.is_approved());
drop policy if exists "aprovados alteram" on public.plants;
create policy "aprovados alteram" on public.plants for update to authenticated using (public.is_approved()) with check (public.is_approved());
drop policy if exists "aprovados apagam" on public.plants;
create policy "aprovados apagam" on public.plants for delete to authenticated using (public.is_approved());
revoke all on public.plants from anon;
grant select, insert, update, delete on public.plants to authenticated;

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; reg text; nome text; acao text; oque text;
begin
  if tg_op <> 'INSERT' then o := old.data; reg := old.id; end if;
  if tg_op <> 'DELETE' then n := new.data; reg := new.id; end if;
  if tg_op = 'UPDATE' and o = n then return null; end if;
  nome := coalesce(n->>'nome', o->>'nome', reg);
  oque := case tg_table_name when 'samples' then 'a amostra' when 'plants' then 'a planta' else 'o reagente' end;
  if tg_op = 'INSERT' then acao := 'criou';
  elsif tg_op = 'DELETE' then acao := 'apagou';
  elsif (o - 'nome' - 'tipo' - 'data' - 'resp' - 'obs' - 'tam' - 'cor' - 'cat' - 'codigo' - 'especie' - 'variedade' - 'orientador' - 'status' - 'trat' - 'vigor' - 'sint' - 'ev' - 'fotos')
        is distinct from (n - 'nome' - 'tipo' - 'data' - 'resp' - 'obs' - 'tam' - 'cor' - 'cat' - 'codigo' - 'especie' - 'variedade' - 'orientador' - 'status' - 'trat' - 'vigor' - 'sint' - 'ev' - 'fotos') then acao := 'moveu';
  else acao := 'alterou';
  end if;
  perform public.log_it(tg_table_name, reg, acao, initcap(acao) || ' ' || oque || ' "' || nome || '"', o, n);
  return null;
end $$;

drop trigger if exists audit on public.plants;
create trigger audit after insert or update or delete on public.plants for each row execute function public.audit_row();

create or replace function public.audit_config() returns trigger
language plpgsql security definer set search_path = public as $$
declare oe jsonb; ne jsonb; oa jsonb; na jsonb; k text; nome text; mudou boolean := false;
begin
  if tg_op = 'UPDATE' and old.data = new.data then return null; end if;
  select coalesce(jsonb_object_agg(x->>'id', x), '{}') into oe
    from jsonb_path_query(case when tg_op = 'INSERT' then '{}'::jsonb else old.data end, '$.envs[*].equip[*]') x;
  select coalesce(jsonb_object_agg(x->>'id', x), '{}') into ne
    from jsonb_path_query(new.data, '$.envs[*].equip[*]') x;
  select coalesce(jsonb_object_agg(x->>'id', x - 'equip'), '{}') into oa
    from jsonb_path_query(case when tg_op = 'INSERT' then '{}'::jsonb else old.data end, '$.envs[*]') x;
  select coalesce(jsonb_object_agg(x->>'id', x - 'equip'), '{}') into na
    from jsonb_path_query(new.data, '$.envs[*]') x;

  for k in select jsonb_object_keys(ne) loop
    nome := ne->k->>'nome';
    if not oe ? k then
      perform public.log_it('equip', k, 'criou', 'Criou o equipamento "' || nome || '"', null, ne->k); mudou := true;
    elsif oe->k <> ne->k then
      perform public.log_it('equip', k,
        case when ((oe->k) - 'pos') = ((ne->k) - 'pos') then 'moveu' else 'alterou' end,
        case when ((oe->k) - 'pos') = ((ne->k) - 'pos') then 'Mudou de lugar o equipamento "' || nome || '"'
             else 'Alterou o equipamento "' || nome || '"' end,
        oe->k, ne->k); mudou := true;
    end if;
  end loop;
  for k in select jsonb_object_keys(oe) loop
    if not ne ? k then
      perform public.log_it('equip', k, 'apagou', 'Apagou o equipamento "' || (oe->k->>'nome') || '"', oe->k, null); mudou := true;
    end if;
  end loop;
  for k in select jsonb_object_keys(na) loop
    if not oa ? k then
      perform public.log_it('env', k, 'criou', 'Criou o ambiente "' || (na->k->>'nome') || '"', null, na->k); mudou := true;
    elsif oa->k <> na->k then
      perform public.log_it('env', k, 'alterou',
        case when (oa->k->>'nome') is distinct from (na->k->>'nome') then 'Renomeou o ambiente para "' || (na->k->>'nome') || '"'
             else 'Alterou as bancadas de "' || (na->k->>'nome') || '"' end, oa->k, na->k); mudou := true;
    end if;
  end loop;
  for k in select jsonb_object_keys(oa) loop
    if not na ? k then
      perform public.log_it('env', k, 'apagou', 'Apagou o ambiente "' || (oa->k->>'nome') || '"', oa->k, null); mudou := true;
    end if;
  end loop;
  if not mudou then
    perform public.log_it('config', '1', 'alterou', 'Reorganizou a estrutura', null, null);
  end if;
  return null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.plants;
exception when duplicate_object then null;
end $$;

-- Fotos das plantas: pasta privada "plantas" no Storage do Supabase
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plantas', 'plantas', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "plantas: aprovados veem" on storage.objects;
create policy "plantas: aprovados veem" on storage.objects for select to authenticated using (bucket_id = 'plantas' and public.is_approved());
drop policy if exists "plantas: aprovados enviam" on storage.objects;
create policy "plantas: aprovados enviam" on storage.objects for insert to authenticated with check (bucket_id = 'plantas' and public.is_approved());
drop policy if exists "plantas: aprovados apagam" on storage.objects;
create policy "plantas: aprovados apagam" on storage.objects for delete to authenticated using (bucket_id = 'plantas' and public.is_approved());

update public.config
   set data = jsonb_set(data, '{envs}', coalesce(data->'envs', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
     'id', 'estufa4', 'nome', 'Estufa 4', 'tipo', 'estufa', 'equip', '[]'::jsonb,
     'banc', jsonb_build_array(
       jsonb_build_object('id', 'bE', 'nome', 'Bancada esquerda', 'fil', 2, 'vas', 38),
       jsonb_build_object('id', 'bD', 'nome', 'Bancada direita',  'fil', 2, 'vas', 38)))))
 where id = 1
   and not exists (select 1 from jsonb_array_elements(coalesce(data->'envs', '[]'::jsonb)) e where e->>'id' = 'estufa4');
