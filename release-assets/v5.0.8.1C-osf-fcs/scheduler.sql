begin;

select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'osf_fcs_2026_r1_worker',
  'Worker credential for OSF-FCS Round 1'
) where not exists (select 1 from vault.secrets where name = 'osf_fcs_2026_r1_worker');

select cron.schedule('gamecast-osf-fcs-2026-r1', '5 seconds', $job$
  select net.http_post(
    url := 'https://xsvdmcipviejxynkdbhq.supabase.co/functions/v1/gamecast-v5-0-8-1c-osf-fcs-r1?action=tick',
    headers := jsonb_build_object('x-gamecast-worker', secret.decrypted_secret),
    timeout_milliseconds := 10000
  )
  from osf_fcs_2026_r1.source_heads head
  join osf_fcs_2026_r1.source_commits source_row using (session_id, state_version)
  left join osf_fcs_2026_r1.wp_progress progress using (session_id)
  cross join vault.decrypted_secrets secret
  where head.session_id = 'osf-fcs-2026-r1-operating'
    and secret.name = 'osf_fcs_2026_r1_worker'
    and (
      coalesce(progress.source_version, -1) < head.state_version
      or exists (select 1 from jsonb_array_elements(source_row.games) game where game->>'lifecycle' in ('ACTIVE', 'EDIT', 'DELAY'))
    );
$job$);

commit;
