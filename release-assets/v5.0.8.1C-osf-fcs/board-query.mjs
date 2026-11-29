// Return the scoreboard from one committed revision, without transferring histories.
export const boardQuery = `
select h.state_version, c.engine_version, c.committed_at,
  (select jsonb_agg(jsonb_build_object(
    'id', g->'id', 'away', g->'away'->'name', 'home', g->'home'->'name',
    'awayRecord', g->'away'->'record', 'homeRecord', g->'home'->'record',
    'homeSeed', g->'homeSeed', 'network', g->'network', 'kickoffET', g->'kickoffET',
    'kickoffZulu', g->'kickoffZulu', 'activity', g->'activity', 'lifecycle', g->'lifecycle',
    'period', g->'activePeriod', 'clockSeconds', g->'scoreboardSeconds',
    'score', scores.totals
  ) || case when $2::boolean then '{}'::jsonb else jsonb_build_object(
    'speed', g->'speed', 'auto', g->'auto', 'onAir', g->'onAir',
    'operatorPaused', g->'operatorPaused', 'quarterSeconds', g->'quarterLengthSeconds',
    'glSeconds', g->'glSeconds', 'throughEventSequence', jsonb_array_length(g->'history') - 1,
    'runId', g->'runId'
  ) end order by ordinal) from jsonb_array_elements(c.games) with ordinality as game(g, ordinal)
  cross join lateral (select jsonb_build_array(
    coalesce(sum((value->>0)::integer), 0), coalesce(sum((value->>1)::integer), 0)
  ) totals from jsonb_each(g->'scores') where key ~ '^(1|2|3|4|OT|[2-9]OT|[1-9][0-9]+OT)$') scores
  ) as games
from osf_fcs_2026_r1.source_heads h
join osf_fcs_2026_r1.source_commits c using (session_id, state_version)
where h.session_id = $1
`;
