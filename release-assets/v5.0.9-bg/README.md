# GameCast 5.0.9.BG

The 2026–27 OSF non-CFP release uses a dedicated schema, RPC, scheduler job and session in the existing Supabase project. The GitHub Pages workflow overlays only the bowls-bg route onto the latest successful Pages artifact. The Chairman Console and Condensed UI 1.4 use the bowl session.

The Edge Function bundle receives inputs.json at deploy time. That file contains the approved 28-game bowl slate and 121 R5 ratings through Week 15. Each game initializes with the established BOWL timing profile. BG0001 through BG0028 are release-local IDs, and Team 1 and Team 2 fill the away and home display slots in the supplied order. Bowls use neutral-site treatment because no home-field designation was supplied.

Run ROLLBACK.sql to disable only BG writes and progression while retaining the bowl session.
