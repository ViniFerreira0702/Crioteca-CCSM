-- =====================================================================
-- Crioteca · Laboratório de Biotecnologia — CCSM / IAC
-- Esquema do banco (Supabase). Cole tudo no SQL Editor e clique em Run.
-- Pode rodar de novo sem perder dados.
-- =====================================================================

-- ---------- Perfis (cadastro, orientador e aprovação) ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  username    text not null unique check (username ~ '^[a-zA-Z0-9._-]{3,30}$'),
  nome        text not null default '' check (char_length(nome) <= 80),
  orientador  text not null check (char_length(orientador) between 1 and 60),
  status      text not null default 'pendente' check (status in ('pendente','aprovado','recusado')),
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  decided_by  uuid references auth.users(id) on delete set null,
  decided_at  timestamptz
);

-- Aluno(a) ou orientador(a)
alter table public.profiles add column if not exists papel text not null default 'aluno';
alter table public.profiles drop constraint if exists profiles_papel_check;
alter table public.profiles add constraint profiles_papel_check check (papel in ('aluno','orientador'));

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'aprovado')
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'aprovado' and is_admin)
$$;

-- Ninguém se aprova sozinho: pelo app, só um admin muda status e admin.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      if new.id is distinct from auth.uid() then raise exception 'Perfil de outro usuário'; end if;
      new.status := 'pendente'; new.is_admin := false; new.decided_by := null; new.decided_at := null;
      -- A primeira pessoa a se cadastrar vira administradora e já entra aprovada.
      if not exists (select 1 from public.profiles where is_admin) then
        new.status := 'aprovado'; new.is_admin := true; new.decided_at := now();
      end if;
    end if;
    new.email := (select u.email from auth.users u where u.id = new.id);
    new.created_at := now();
  else
    new.id := old.id; new.created_at := old.created_at; new.email := old.email;
    if auth.uid() is not null and not public.is_admin() then
      new.status := old.status; new.is_admin := old.is_admin;
      new.decided_by := old.decided_by; new.decided_at := old.decided_at;
    elsif new.status is distinct from old.status then
      new.decided_by := auth.uid(); new.decided_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

alter table public.profiles enable row level security;
drop policy if exists "perfil: ver o proprio ou admin" on public.profiles;
create policy "perfil: ver o proprio ou admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "perfil: criar o proprio" on public.profiles;
create policy "perfil: criar o proprio" on public.profiles for insert to authenticated
  with check (id = auth.uid());
drop policy if exists "perfil: editar o proprio ou admin" on public.profiles;
create policy "perfil: editar o proprio ou admin" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
drop policy if exists "perfil: admin apaga" on public.profiles;
create policy "perfil: admin apaga" on public.profiles for delete to authenticated
  using (public.is_admin() and id <> auth.uid());

-- ---------- Dados do mapa ----------
create table if not exists public.config (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid, updated_at timestamptz not null default now()
);
create table if not exists public.samples (
  id text primary key,
  data jsonb not null,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid, updated_at timestamptz not null default now()
);
create table if not exists public.items (
  id text primary key,
  data jsonb not null,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid, updated_at timestamptz not null default now()
);

-- Quem criou e quem alterou por último é gravado pelo servidor, não pelo app.
create or replace function public.stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
  else
    new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  new.updated_by := auth.uid(); new.updated_at := now();
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['config','samples','items'] loop
    execute format('drop trigger if exists stamp on public.%I', t);
    execute format('create trigger stamp before insert or update on public.%I for each row execute function public.stamp()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "aprovados leem" on public.%I', t);
    execute format('create policy "aprovados leem" on public.%I for select to authenticated using (public.is_approved())', t);
    execute format('drop policy if exists "aprovados escrevem" on public.%I', t);
    execute format('create policy "aprovados escrevem" on public.%I for insert to authenticated with check (public.is_approved())', t);
    execute format('drop policy if exists "aprovados alteram" on public.%I', t);
    execute format('create policy "aprovados alteram" on public.%I for update to authenticated using (public.is_approved()) with check (public.is_approved())', t);
    execute format('drop policy if exists "aprovados apagam" on public.%I', t);
    execute format('create policy "aprovados apagam" on public.%I for delete to authenticated using (public.is_approved())', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- ---------- Histórico (só leitura pelo app; só o servidor escreve) ----------
create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  user_id     uuid,
  username    text,
  orientador  text,
  tabela      text not null,
  registro    text,
  acao        text not null,
  resumo      text,
  antes       jsonb,
  depois      jsonb
);
create index if not exists audit_log_reg on public.audit_log (tabela, registro);
create index if not exists audit_log_at on public.audit_log (at desc);
alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
drop policy if exists "aprovados leem historico" on public.audit_log;
create policy "aprovados leem historico" on public.audit_log for select to authenticated
  using (public.is_approved());

create or replace function public.log_it(p_tabela text, p_reg text, p_acao text, p_resumo text, p_antes jsonb, p_depois jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare u public.profiles;
begin
  select * into u from public.profiles where id = auth.uid();
  insert into public.audit_log (user_id, username, orientador, tabela, registro, acao, resumo, antes, depois)
  values (auth.uid(), u.username, case when u.papel = 'orientador' then 'orientador(a)' else u.orientador end,
          p_tabela, p_reg, p_acao, p_resumo, p_antes, p_depois);
end $$;
revoke execute on function public.log_it(text,text,text,text,jsonb,jsonb) from public, anon, authenticated;

-- Amostras e reagentes: criou / alterou / moveu / apagou
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; reg text; nome text; acao text; oque text;
begin
  if tg_op <> 'INSERT' then o := old.data; reg := old.id; end if;
  if tg_op <> 'DELETE' then n := new.data; reg := new.id; end if;
  if tg_op = 'UPDATE' and o = n then return null; end if;
  nome := coalesce(n->>'nome', o->>'nome', reg);
  oque := case when tg_table_name = 'samples' then 'a amostra' else 'o reagente' end;
  if tg_op = 'INSERT' then acao := 'criou';
  elsif tg_op = 'DELETE' then acao := 'apagou';
  elsif (o - 'nome' - 'tipo' - 'data' - 'resp' - 'obs' - 'tam' - 'cor' - 'cat')
        is distinct from (n - 'nome' - 'tipo' - 'data' - 'resp' - 'obs' - 'tam' - 'cor' - 'cat') then acao := 'moveu';
  else acao := 'alterou';
  end if;
  perform public.log_it(tg_table_name, reg, acao, initcap(acao) || ' ' || oque || ' "' || nome || '"', o, n);
  return null;
end $$;

-- Estrutura (ambientes e equipamentos): um registro por equipamento mudado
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
      perform public.log_it('env', k, 'alterou', 'Renomeou o ambiente para "' || (na->k->>'nome') || '"', oa->k, na->k); mudou := true;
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

drop trigger if exists audit on public.samples;
create trigger audit after insert or update or delete on public.samples for each row execute function public.audit_row();
drop trigger if exists audit on public.items;
create trigger audit after insert or update or delete on public.items for each row execute function public.audit_row();
drop trigger if exists audit on public.config;
create trigger audit after insert or update on public.config for each row execute function public.audit_config();

-- Aprovações também ficam no histórico
create or replace function public.audit_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_it('profiles', new.id::text, 'cadastrou', 'Pediu acesso: ' || new.username || case when new.papel = 'orientador' then ' (orientador(a))' else ' (aluno(a) de ' || new.orientador || ')' end, null, null);
  elsif new.status is distinct from old.status then
    perform public.log_it('profiles', new.id::text, new.status,
      case new.status when 'aprovado' then 'Aprovou ' when 'recusado' then 'Recusou ' else 'Voltou para pendente: ' end || new.username, null, null);
  end if;
  return null;
end $$;
drop trigger if exists audit on public.profiles;
create trigger audit after insert or update on public.profiles for each row execute function public.audit_profile();

-- ---------- Permissões da API (explícitas: funcionam mesmo com "Grant API access" desligado) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.config, public.samples, public.items to authenticated;
revoke all on public.profiles, public.config, public.samples, public.items from anon;
grant select on public.audit_log to authenticated;
grant execute on function public.is_approved(), public.is_admin() to authenticated;

-- ---------- Tempo real (o mapa atualiza sozinho para todo mundo) ----------
do $$ declare t text; begin
  foreach t in array array['config','samples','items','profiles'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
