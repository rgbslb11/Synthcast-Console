-- Only after explicit rollback approval. Never delete results or game activity.
-- The compatibility runtime and schema must still be installed during this step.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $bg_rollback$
DECLARE
  current_session gamecast_bg.sessions%rowtype;
  original_ids text[] := ARRAY(SELECT 'BG'||lpad(n::text,4,'0') FROM generate_series(1,28) n);
  expanded_ids text[] := ARRAY(SELECT 'BG'||lpad(n::text,4,'0') FROM generate_series(1,30) n);
  stored_ids text[];
  retained jsonb;
  next_version bigint;
BEGIN
  PERFORM 1 FROM gamecast_bg.release_control WHERE singleton FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'BG release control missing'; END IF;
  SELECT * INTO STRICT current_session FROM gamecast_bg.sessions
    WHERE public_slug='bg509-2026121600000001' AND engine_version='GC-5.0.9.BG'
    AND week_key='2026-27-BG' AND data_version='OSF-BG-R5-W15' FOR UPDATE;
  SELECT array_agg(g->>'id' ORDER BY ord) INTO stored_ids
    FROM jsonb_array_elements(current_session.state) WITH ORDINALITY AS a(g,ord);
  IF stored_ids=original_ids THEN RAISE NOTICE 'Original slate already present; no-op.'; RETURN; END IF;
  IF stored_ids IS DISTINCT FROM expanded_ids OR NOT EXISTS(
      SELECT 1 FROM gamecast_bg.events WHERE session_id=current_session.session_id
      AND event_type='V508_SLATE_AMENDMENT'
      AND payload->>'amendment_id'='OSF-BG-20261224-SLATE30-R1') THEN
    RAISE EXCEPTION 'Rollback rejected: missing exact imported state';
  END IF;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(current_session.state) g WHERE
    g->>'lifecycle' IN ('ACTIVE','EDIT','DELAY') OR g->>'auto'='true' OR g->>'onAir'='true'
    OR (g->>'lifecycle'='UNLAUNCHED' AND (
         g#>>'{deadman,status}'='BLOCKED' OR
         (g#>>'{deadman,status}'='ARMED' AND
           COALESCE((g#>>'{deadman,dueZulu}')::timestamptz,'-infinity'::timestamptz) <= clock_timestamp()+interval '30 minutes')
       ))) THEN
    RAISE EXCEPTION 'Rollback blocked while BG operations are active';
  END IF;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(current_session.state) g WHERE g->>'id' IN ('BG0029','BG0030')
    AND (g->>'lifecycle' IS DISTINCT FROM 'UNLAUNCHED'
      OR g->>'activity' IS DISTINCT FROM 'UPCOMING'
      OR g->>'runNumber' IS DISTINCT FROM '1'
      OR g->>'glSeconds' IS DISTINCT FROM '0'
      OR g#>>'{deadman,status}' IS DISTINCT FROM 'UNARMED'
      OR g->>'launchedAt' IS NOT NULL OR g->>'completedAt' IS NOT NULL
      OR g->'history' IS DISTINCT FROM '[]'::jsonb OR g->'runHistory' IS DISTINCT FROM '[]'::jsonb))
    OR EXISTS(SELECT 1 FROM gamecast_bg.events WHERE session_id=current_session.session_id AND game_id IN ('BG0029','BG0030'))
    OR EXISTS(SELECT 1 FROM gamecast_bg.final_snapshots WHERE game_id IN ('BG0029','BG0030')) THEN
    RAISE EXCEPTION 'ROLLBACK BLOCKED: amended game has operator activity or result evidence; forward repair only';
  END IF;
  SELECT jsonb_agg(g ORDER BY ord) INTO retained
    FROM jsonb_array_elements(current_session.state) WITH ORDINALITY AS a(g,ord)
    WHERE ord<=28;
  next_version:=current_session.state_version+1;
  UPDATE gamecast_bg.sessions SET state=retained,state_version=next_version,updated_at=clock_timestamp()
    WHERE session_id=current_session.session_id AND state_version=current_session.state_version;
  IF NOT FOUND THEN RAISE EXCEPTION 'State version conflict'; END IF;
  INSERT INTO gamecast_bg.events(session_id,state_version,event_sequence,event_type,game_id,actor_id,payload)
    VALUES(current_session.session_id,next_version,0,'V508_SLATE_AMENDMENT_ROLLBACK',NULL,'MAINTENANCE_BG_SLATE30',
       jsonb_build_object('amendment_id','OSF-BG-20261224-SLATE30-R1','removed_ids',jsonb_build_array('BG0029','BG0030'),'game_count',28,'previous_state_version',current_session.state_version));
END
$bg_rollback$;
COMMIT;
