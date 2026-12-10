-- Atualização: cadastro como aluno(a) ou orientador(a).
-- Rode uma vez no SQL Editor. Não apaga nada.
-- Aluno(a) ou orientador(a)
alter table public.profiles add column if not exists papel text not null default 'aluno';
alter table public.profiles drop constraint if exists profiles_papel_check;
alter table public.profiles add constraint profiles_papel_check check (papel in ('aluno','orientador'));

create or replace function public.log_it(p_tabela text, p_reg text, p_acao text, p_resumo text, p_antes jsonb, p_depois jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare u public.profiles;
begin
  select * into u from public.profiles where id = auth.uid();
  insert into public.audit_log (user_id, username, orientador, tabela, registro, acao, resumo, antes, depois)
  values (auth.uid(), u.username, case when u.papel = 'orientador' then 'orientador(a)' else u.orientador end,
          p_tabela, p_reg, p_acao, p_resumo, p_antes, p_depois);
end $$;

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
