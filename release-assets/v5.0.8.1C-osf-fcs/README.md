# GameCast 5.0.8.1C OSF-FCS Round 1

Baseline `bced1a0142fe3ab09237c4a445dc7f6b5c43ae6f` from `release/gamecast-v5.1.0-week14`. All 19 backend files at that commit matched the active Supabase Edge Function v5 when the replica was prepared. The hosted Week 14 UI supplies the Chairman console layout and controls. The read-only scoreboard uses the same styling and reads the same committed FCS state.

| Surface | Identifier |
| --- | --- |
| Supabase project | `xsvdmcipviejxynkdbhq` (`GameCast-5.0-QA`) |
| Database schema | `osf_fcs_2026_r1` |
| Operating session | `osf-fcs-2026-r1-operating` |
| Edge Function | `gamecast-v5-0-8-1c-osf-fcs-r1` |
| Scheduler job | `gamecast-osf-fcs-2026-r1` |
| Chairman console | `v5.0.8.1C/osf-fcs/round-1/` |
| Public scoreboard | `v5.0.8.1C/osf-fcs/round-1/scoreboard.html` |

`round-1.json` supplies the six approved matchups and twelve teams. The build passes their overall, offense, and defense ratings straight into the retained engine at the supplied scale. Team IDs remain six-digit strings. Games are loaded at revision zero in `UNLAUNCHED` state. Existing active Week 14 Chairman authorization is copied as a new grant scoped to the FCS operating session. An FCS-only Vault credential authenticates the scheduler, which issues Edge Function calls only while a game is running or a source revision awaits win probability processing.

```bash
node scripts/build-osf-fcs-round1.mjs
node scripts/verify-osf-fcs-round1.mjs
```

The build writes the deployable function, schema, private genesis and static Pages assets under the ignored `out/osf-fcs-round1` directory. Keep `genesis.json` private because it contains simulation seeds. Initialize the schema from `schema.sql`, commit the genesis through `commit_source` at expected version `-1`, and add the separately scoped Chairman grant. Deploy the new function before applying `scheduler.sql`. The release workflow appends the static assets to the verified prior Pages artifact.

The preceding Pages artifact expired. `retained-pages.json` enumerates the complete archive from the successful November 26 publication log. The workflow can restore those paths from the live site only when the preceding run and source commit match the inventory. It checks every retained file against the live site again before creating the new archive.

No approved FCS win probability prior was supplied. The live baseline reports `PREGAME_INPUTS_MISSING` for those games. Detailed statistics, play-by-play, drives and field position continue through overtime. The possession-time statistic uses the regulation game clock.

## Rollback

Disable only `gamecast-osf-fcs-2026-r1` with `cron.alter_job`. To remove the routes, rebuild Pages from the latest verified artifact while removing only `v5.0.8.1C/osf-fcs/round-1/`. Preserve the FCS journal and accepted results for recovery; disabling the scheduler leaves the database history available for inspection.
