-- =========================================================
-- Ritmo: o sexo deixa de ser pedido e guardado (versão 4.6.0, 02/12/2026)
--
-- Nenhuma função do app usava esse dado, e a LGPD só permite guardar o necessário
-- (art. 6º, III). A versão 4.6.0 do site não pede mais o sexo nem lê a coluna.
--
-- ORDEM: rode SÓ DEPOIS de publicar a 4.6.0. A versão anterior do site ainda lê
-- perfis.sexo e pararia de carregar o perfil se a coluna sumisse antes.
--
--   1. o gatilho de cadastro passa a criar o perfil só com o nome;
--   2. o sexo sai dos dados do cadastro no login (auth.users e auth.identities),
--      onde ficava porque ia junto no signUp;
--   3. a coluna perfis.sexo é removida, com a regra perfis_sexo_check e a permissão dela.
-- Não tem volta: os valores apagados não podem ser recuperados.
-- =========================================================

-- 1) Cadastro: perfil só com o nome
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'nome', ''), '[<>[:cntrl:]]', '', 'g')), 80);
begin
  insert into public.perfis (id, nome)
  values (
    new.id,
    case when v_nome <> '' then v_nome else left(split_part(new.email, '@', 1), 80) end
  );
  return new;
end;
$$;
revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- 2) Sexo fora dos dados do cadastro no login
update auth.users
  set raw_user_meta_data = raw_user_meta_data - 'sexo'
  where raw_user_meta_data ? 'sexo';
update auth.identities
  set identity_data = identity_data - 'sexo'
  where identity_data ? 'sexo';

-- 3) Coluna removida (a regra perfis_sexo_check e o GRANT da coluna saem junto)
alter table public.perfis drop column if exists sexo;
