-- =========================================================
-- Ritmo: limite de mensagens de feedback mais apertado (03/12/2026)
--
-- Vale para Relatar problema, Sugerir funcionalidade e Feedback geral.
-- Antes: até 20 mensagens por conta a cada 24 horas, sem limite total.
-- Agora, por conta:
--   - até 5 mensagens a cada 24 horas;
--   - até 30 mensagens a cada 30 dias (janela móvel, contada a partir de agora).
-- Sem o limite de 30 dias, poucas contas automáticas conseguiriam encher o banco
-- do plano gratuito (500 MB) em um mês.
--
-- Quando as duas regras estouram, o aviso é o dos 30 dias, que é a espera mais longa.
-- A trava por conta (pg_advisory_xact_lock) continua: pedidos simultâneos da mesma
-- conta esperam a vez e não passam do limite. O índice feedbacks_usuario_criado_idx
-- (usuario_id, criado_em desc) atende as duas contagens.
-- Não apaga nem altera nenhuma mensagem já gravada.
-- =========================================================

-- security definer: a contagem precisa ler a tabela, que a conta não pode ler.
create or replace function public.validar_feedback()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('ritmo:feedbacks:' || new.usuario_id::text, 0));
  if (select count(*) from public.feedbacks
      where usuario_id = new.usuario_id and criado_em > now() - interval '30 days') >= 30 then
    raise exception 'Você já mandou 30 mensagens nos últimos 30 dias. Tente de novo daqui a alguns dias.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.feedbacks
      where usuario_id = new.usuario_id and criado_em > now() - interval '1 day') >= 5 then
    raise exception 'Você já mandou muitas mensagens hoje. Tente de novo amanhã.' using errcode = 'P0001';
  end if;
  new.criado_em := now();
  return new;
end;
$$;

-- A função só roda pelo gatilho: ninguém chama pela API
revoke execute on function public.validar_feedback() from public, anon, authenticated;
