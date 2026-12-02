-- =========================================================
-- Ritmo: limites por conta que valem mesmo com pedidos simultâneos (28/11/2026)
--
-- Os gatilhos de limite contam as linhas da conta antes de inserir. Duas inserções
-- da mesma conta ao mesmo tempo não enxergam uma a outra e as duas passam na
-- contagem, então dava para passar um pouco dos limites (300 eventos, 1.500 noites,
-- 2.000 dias de check-in e 20 mensagens por dia).
--
-- Agora cada gatilho pega uma trava da conta naquela tabela (pg_advisory_xact_lock)
-- antes de contar. Inserções simultâneas da mesma conta esperam a anterior terminar,
-- e a contagem passa a enxergar a linha que acabou de entrar. A trava se solta
-- sozinha no fim da transação. Contas diferentes e tabelas diferentes não esperam
-- umas pelas outras. Alterações (UPDATE) não pegam trava: não mudam a contagem.
-- =========================================================

create or replace function public.limitar_eventos_por_usuario()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('ritmo:eventos:' || new.usuario_id::text, 0));
  if (select count(*) from public.eventos where usuario_id = new.usuario_id) >= 300 then
    raise exception 'Limite de 300 eventos por usuário atingido.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function public.validar_registro_sono()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.data > current_date + 1 then
    raise exception 'O registro de sono não pode ser de uma data futura.' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('ritmo:registros_sono:' || new.usuario_id::text, 0));
    if not exists (select 1 from public.registros_sono where usuario_id = new.usuario_id and data = new.data)
       and (select count(*) from public.registros_sono where usuario_id = new.usuario_id) >= 1500 then
      raise exception 'Limite de 1.500 noites registradas atingido. Exclua noites antigas para registrar novas.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.validar_checkin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Dia de descanso só pode ser planejado para hoje ou depois (1 dia de folga por fuso horário)
  if new.dia_descanso and (tg_op = 'INSERT' or not old.dia_descanso) and new.data < current_date - 1 then
    raise exception 'Dias de descanso precisam ser planejados para hoje ou para frente.' using errcode = 'P0001';
  end if;
  if new.data > current_date + 400 then
    raise exception 'Data muito distante.' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('ritmo:checkins_diarios:' || new.usuario_id::text, 0));
    if not exists (select 1 from public.checkins_diarios where usuario_id = new.usuario_id and data = new.data)
       and (select count(*) from public.checkins_diarios where usuario_id = new.usuario_id) >= 2000 then
      raise exception 'Limite de 2.000 dias de check-in atingido. Exclua dias antigos para continuar.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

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
      where usuario_id = new.usuario_id and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já mandou muitas mensagens hoje. Tente de novo amanhã.' using errcode = 'P0001';
  end if;
  new.criado_em := now();
  return new;
end;
$$;

-- As funções só rodam pelos gatilhos: ninguém chama pela API
revoke execute on function public.limitar_eventos_por_usuario() from public, anon, authenticated;
revoke execute on function public.validar_registro_sono() from public, anon, authenticated;
revoke execute on function public.validar_checkin() from public, anon, authenticated;
revoke execute on function public.validar_feedback() from public, anon, authenticated;
