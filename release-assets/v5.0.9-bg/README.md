# GameCast 5.0.9.BG

The 2026–27 OSF non-CFP release uses a dedicated schema, RPC, scheduler job and session in the existing Supabase project. The GitHub Pages workflow overlays only the bowls-bg route onto the latest successful Pages artifact. The Chairman Console and Condensed UI 1.4 use the bowl session.

The Edge Function bundle receives inputs.json at deploy time. The original 28-game slate and 121 R5 ratings through Week 15 are preserved. The 2026-12-24 schedule amendment expands the slate to 30 games, adding BG0029 and BG0030 without renumbering BG0001–BG0028. Each game initializes with the established BOWL timing profile. Team 1 and Team 2 fill the away and home display slots in the supplied order, with neutral-site treatment. During deployment and for old receipts, exact 28-game and 30-game boards are supported; new sessions require the entire amended 30-game slate.
 
The 30-game amendment is subject to the Chairman's post-Hawaii Bowl activation gate. See [controlled amendment and rollback](amendments/2026-12-24-slate30/README.md). Do not commit the private deployment inputs or generated game state.

Run ROLLBACK.sql to disable only BG writes and progression while retaining the bowl session.
