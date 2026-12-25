-- Phase A only. Existing sessions continue to use 28 or 30 exact canonical IDs.
-- Apply ONLY following Chairman approval in a quiet window.
BEGIN;
SET LOCAL lock_timeout = '5s';
-- Preserve all future armed launches, but fail closed if one is due soon.
DO $quiet_window$ BEGIN
  PERFORM 1 FROM gamecast_bg.release_control WHERE singleton FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'BG release control missing'; END IF;
  IF EXISTS (SELECT 1 FROM gamecast_bg.sessions s CROSS JOIN LATERAL jsonb_array_elements(s.state) g
    WHERE g->>'lifecycle' IN ('ACTIVE','EDIT','DELAY') OR g->>'auto'='true' OR g->>'onAir'='true' OR
      (g->>'lifecycle'='UNLAUNCHED' AND (g#>>'{deadman,status}'='BLOCKED' OR
        (g#>>'{deadman,status}'='ARMED' AND COALESCE((g#>>'{deadman,dueZulu}')::timestamptz,'-infinity'::timestamptz)<=clock_timestamp()+interval '30 minutes'))))
  THEN RAISE EXCEPTION 'BLOCKED: no quiet BG maintenance window'; END IF;
  IF NOT EXISTS (SELECT 1 FROM gamecast_bg.sessions s CROSS JOIN LATERAL jsonb_array_elements(s.state) g
    WHERE s.public_slug='bg509-2026121600000001' AND g->>'id'='BG0012' AND g->>'bowl'='Hawaii Bowl'
      AND g->>'lifecycle' IN ('FINAL_PENDING','LOCKED','READY','FINAL') AND g->>'activity'='FINAL')
  THEN RAISE EXCEPTION 'BLOCKED: Chairman requires Hawaii Bowl final before activation'; END IF;
END $quiet_window$;
ALTER TABLE gamecast_bg.sessions DROP CONSTRAINT sessions_state_check;
ALTER TABLE gamecast_bg.sessions ADD CONSTRAINT sessions_state_check
  CHECK (jsonb_typeof(state) = 'array' AND jsonb_array_length(state) IN (28,30));
CREATE OR REPLACE FUNCTION gamecast_bg.commit_state(p_session_id uuid, p_expected_version bigint, p_state jsonb, p_events jsonb, p_actor_id text, p_idempotency_key text, p_request_hash text, p_stamp timestamp with time zone)
 RETURNS TABLE(response jsonb, replayed boolean)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'gamecast_bg'
AS $function$
declare
  current_session gamecast_bg.sessions%rowtype;
  prior_request gamecast_bg.requests%rowtype;
  next_version bigint;
  event jsonb;
  event_sequence integer := 0;
  committed_response jsonb;
  release_writes_enabled boolean;
begin
  if p_actor_id is null or p_actor_id = '' then raise exception 'actor required'; end if;
  if p_actor_id <> 'SCHEDULER' then
    if p_actor_id !~ '^[a-f0-9-]{36}$' or not gamecast_bg.authorize_operator(p_actor_id::uuid) then raise exception 'Chairman forbidden'; end if;
  end if;
  select writes_enabled into release_writes_enabled from gamecast_bg.release_control where singleton for share;
  if release_writes_enabled is distinct from true then raise exception 'release writes disabled'; end if;
  if p_expected_version is null or p_expected_version < 1 then raise exception 'version required'; end if;
  if p_idempotency_key !~ '^[A-Za-z0-9._~-]{16,128}$' then raise exception 'invalid idempotency key'; end if;
  if p_request_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid request hash'; end if;
  if p_state is null or jsonb_typeof(p_state) <> 'array' or jsonb_array_length(p_state) not in (28,30) then raise exception 'active state count mismatch'; end if;
  if (select count(distinct game->>'id') from jsonb_array_elements(p_state) game) <> jsonb_array_length(p_state) then raise exception 'active game identity mismatch'; end if;
  if (select count(distinct (game->>'kickoffOrder')::integer) from jsonb_array_elements(p_state) game) <> jsonb_array_length(p_state) then
    raise exception 'active kickoff order mismatch';
  end if;
  if (select array_agg(game->>'id' order by (game->>'kickoffOrder')::integer) from jsonb_array_elements(p_state) game)
     <> (case when jsonb_array_length(p_state)=28 then array['BG0001','BG0002','BG0003','BG0004','BG0005','BG0006','BG0007','BG0008','BG0009','BG0010','BG0011','BG0012','BG0013','BG0014','BG0015','BG0016','BG0017','BG0018','BG0019','BG0020','BG0021','BG0022','BG0023','BG0024','BG0025','BG0026','BG0027','BG0028']::text[] else array['BG0001','BG0002','BG0003','BG0004','BG0005','BG0006','BG0007','BG0008','BG0009','BG0010','BG0011','BG0012','BG0013','BG0014','BG0015','BG0016','BG0017','BG0018','BG0019','BG0020','BG0021','BG0022','BG0023','BG0024','BG0025','BG0026','BG0027','BG0028','BG0029','BG0030']::text[] end) then
    raise exception 'active game identity/order mismatch';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) = 0 then raise exception 'audit events required'; end if;

  select * into current_session from gamecast_bg.sessions where session_id = p_session_id for update;
  if not found then raise exception 'session not found'; end if;
  if current_session.week_key <> '2026-27-BG'
     or current_session.engine_version <> 'GC-5.0.9.BG'
     or current_session.public_slug !~ '^bg509-[a-f0-9]{16}$' then
    raise exception 'foreign release/session rejected';
  end if;

  select * into prior_request
  from gamecast_bg.requests
  where session_id = p_session_id and actor_id = p_actor_id and idempotency_key = p_idempotency_key;
  if found then
    if prior_request.request_hash <> p_request_hash then raise exception 'idempotency conflict'; end if;
    response := prior_request.response; replayed := true; return next; return;
  end if;

  if current_session.state_version <> p_expected_version then raise exception 'version conflict'; end if;
  if exists (
    select 1 from jsonb_array_elements(current_session.state) old_game
    join jsonb_array_elements(p_state) new_game on new_game->>'id'=old_game->>'id'
    where old_game#>>'{weather,locked}'='true'
      and old_game->'weather' is distinct from new_game->'weather'
      and not (
        new_game->>'lifecycle'='UNLAUNCHED'
        and new_game->'weather' @> '{"locked":false,"lockedAtZulu":null,"snapshotId":null}'::jsonb
        and ((old_game->'weather')-'locked'::text-'lockedAtZulu'::text-'snapshotId'::text) = ((new_game->'weather')-'locked'::text-'lockedAtZulu'::text-'snapshotId'::text)
        and exists (
          select 1 from jsonb_array_elements(p_events) purge_event
          where purge_event->>'type'='V508_PURGE_NEW_SEED' and purge_event->>'gameId'=old_game->>'id'
        )
      )
  ) then raise exception 'locked weather changed'; end if;
  if (select jsonb_agg(game->'id') from jsonb_array_elements(current_session.state) game)
     is distinct from (select jsonb_agg(game->'id') from jsonb_array_elements(p_state) game) then raise exception 'active game order changed'; end if;
  if p_stamp is null or p_stamp < current_session.last_advanced_at then raise exception 'invalid progression timestamp'; end if;

  next_version := current_session.state_version + 1;
  update gamecast_bg.sessions
     set state = p_state, state_version = next_version, last_advanced_at = p_stamp, updated_at = p_stamp
   where session_id = p_session_id;

  for event in select value from jsonb_array_elements(p_events) loop
    if coalesce(event->>'type','') !~ '^V508_[A-Z0-9_]+$' then raise exception 'invalid event namespace'; end if;
    if event::text ~ '"(seedHex|rngState|pendingRandom|operatorToken|operator_token|operator_token_hash|schedulerSecret)"[[:space:]]*:' then
      raise exception 'private value in event payload';
    end if;
    insert into gamecast_bg.events(session_id,state_version,event_sequence,event_type,game_id,actor_id,payload)
    values (p_session_id,next_version,event_sequence,event->>'type',event->>'gameId',p_actor_id,coalesce(event->'payload','{}'::jsonb));
    event_sequence := event_sequence + 1;
  end loop;

  committed_response := jsonb_build_object(
    'public_slug',current_session.public_slug,
    'engine_version',current_session.engine_version,
    'week_key',current_session.week_key,
    'state_version',next_version,
    'state',p_state
  );
  if p_actor_id = 'SCHEDULER' then
    committed_response := (committed_response - 'state') || jsonb_build_object('receipt_format','scheduler-v1');
  end if;
  insert into gamecast_bg.requests(session_id,actor_id,idempotency_key,request_hash,response,committed_state_version)
  values (p_session_id,p_actor_id,p_idempotency_key,p_request_hash,committed_response,next_version);
  response := committed_response; replayed := false; return next;
end;
$function$;
CREATE OR REPLACE FUNCTION gamecast_bg.create_session(p_owner_user_id uuid, p_public_slug text, p_data_version text, p_state jsonb, p_idempotency_key text, p_request_hash text)
 RETURNS TABLE(response jsonb, replayed boolean)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'gamecast_bg'
AS $function$
declare
  prior_request gamecast_bg.creation_requests%rowtype;
  new_session_id uuid;
  created_response jsonb;
  release_writes_enabled boolean;
begin
  if not gamecast_bg.authorize_operator(p_owner_user_id) then raise exception 'Chairman forbidden'; end if;
  select writes_enabled into release_writes_enabled from gamecast_bg.release_control where singleton for share;
  if release_writes_enabled is distinct from true then raise exception 'release writes disabled'; end if;
  if p_public_slug !~ '^bg509-[a-f0-9]{16}$' then raise exception 'invalid release session'; end if;
  if p_data_version <> 'OSF-BG-R5-W15' then raise exception 'data version mismatch'; end if;
  if p_idempotency_key !~ '^[A-Za-z0-9._~-]{16,128}$' then raise exception 'invalid idempotency key'; end if;
  if p_request_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid request hash'; end if;
  if p_state is null or jsonb_typeof(p_state) <> 'array' or jsonb_array_length(p_state) <> 30 then raise exception 'active state count mismatch'; end if;
  if (select count(distinct game->>'id') from jsonb_array_elements(p_state) game) <> 30 then raise exception 'active game identity mismatch'; end if;
  if (select count(distinct (game->>'kickoffOrder')::integer) from jsonb_array_elements(p_state) game) <> 30 then
    raise exception 'active kickoff order mismatch';
  end if;
  if (select array_agg(game->>'id' order by (game->>'kickoffOrder')::integer) from jsonb_array_elements(p_state) game)
     <> array['BG0001','BG0002','BG0003','BG0004','BG0005','BG0006','BG0007','BG0008','BG0009','BG0010','BG0011','BG0012','BG0013','BG0014','BG0015','BG0016','BG0017','BG0018','BG0019','BG0020','BG0021','BG0022','BG0023','BG0024','BG0025','BG0026','BG0027','BG0028','BG0029','BG0030']::text[] then
    raise exception 'active game identity/order mismatch';
  end if;
  if (select count(*) from gamecast_bg.final_snapshots) <> 0 then raise exception 'Week 14 must not import Week 7 finals'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_state) game
    join gamecast_bg.final_snapshots final on final.game_id = game->>'id'
  ) then raise exception 'final/active game overlap'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_owner_user_id::text || ':' || p_idempotency_key, 0));
  select * into prior_request from gamecast_bg.creation_requests
   where actor_id = p_owner_user_id and idempotency_key = p_idempotency_key;
  if found then
    if prior_request.request_hash <> p_request_hash then raise exception 'idempotency conflict'; end if;
    response := prior_request.response; replayed := true; return next; return;
  end if;

  insert into gamecast_bg.sessions(public_slug,owner_user_id,week_key,engine_version,data_version,state)
  values (p_public_slug,p_owner_user_id,'2026-27-BG','GC-5.0.9.BG',p_data_version,p_state)
  returning session_id into new_session_id;
  created_response := jsonb_build_object(
    'session_id',new_session_id,'public_slug',p_public_slug,'week_key','2026-27-BG',
    'engine_version','GC-5.0.9.BG','data_version',p_data_version,'state_version',1
  );
  insert into gamecast_bg.events(session_id,state_version,event_type,game_id,actor_id,payload)
  values (new_session_id,1,'V508_SESSION_CREATE',null,p_owner_user_id::text,
          jsonb_build_object('data_version',p_data_version,'game_count',30));
  insert into gamecast_bg.creation_requests(actor_id,idempotency_key,request_hash,response)
  values (p_owner_user_id,p_idempotency_key,p_request_hash,created_response);
  response := created_response; replayed := false; return next;
end;
$function$;
COMMIT;
