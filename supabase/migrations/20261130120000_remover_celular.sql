-- =========================================================
-- Ritmo: o celular deixa de ser pedido e guardado (30/11/2026)
--
-- O site não pede mais o celular (nem no cadastro, nem em Dados pessoais).
-- Esta migração apaga os números já guardados e tira a coluna do banco:
--   1. o gatilho de cadastro passa a criar o perfil só com nome e sexo;
--   2. o celular sai dos dados do cadastro no login (auth.users e auth.identities),
--      onde ele ficava porque ia junto no signUp;
--   3. a coluna perfis.celular é removida, com a regra de formato e a permissão dela.
-- Não tem volta: os números apagados não podem ser recuperados.
-- =========================================================

-- 1) Cadastro: perfil só com nome e sexo
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'nome', ''), '[<>[:cntrl:]]', '', 'g')), 80);
  v_sexo text := new.raw_user_meta_data ->> 'sexo';
begin
  insert into public.perfis (id, nome, sexo)
  values (
    new.id,
    case when v_nome <> '' then v_nome else left(split_part(new.email, '@', 1), 80) end,
    case when v_sexo in ('Feminino', 'Masculino', 'Outro', 'Prefiro não informar') then v_sexo end
  );
  return new;
end;
$$;
revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- 2) Celular fora dos dados do cadastro no login
update auth.users
  set raw_user_meta_data = raw_user_meta_data - 'celular'
  where raw_user_meta_data ? 'celular';
update auth.identities
  set identity_data = identity_data - 'celular'
  where identity_data ? 'celular';

-- 3) Coluna removida (a regra perfis_celular_check e o GRANT da coluna saem junto)
alter table public.perfis drop column if exists celular;
