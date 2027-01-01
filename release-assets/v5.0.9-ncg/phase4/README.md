# GameCast 5.0.9_NCG — local integrated Chairman / Public candidate

Status: **QA_ONLY; local functional vertical slice, not deployed, not release-certified.**
Authorized isolated ref: release/gamecast-v5.0.9-ncg; parent f30e7940b85a9b5ea694bd62e3ab46b4b0c1bb06.
Loaded AGENTS.md, GAMECAST_MASTER_ROUTER.md and 05_INTEGRATED_UI_ENGINE_FEATURE.md in full, plus applicable approved Phase 2 contracts. No shared gameplay file changed. No production resources touched.

## Run (Node 24+ with node:sqlite)

From the repository root:

```sh
cd release-assets/v5.0.9-ncg/phase4
read -rs -p "Set a local QA token (at least 16 characters): " NCG_QA_TOKEN; echo
export NCG_QA_TOKEN
node src/server.mjs
```

Open http://127.0.0.1:8765/chairman (authenticate with your local QA token); public read-only http://127.0.0.1:8765/public. The server binds loopback only; not a GitHub Pages or live cloud URL. Default local SQLite file is ncg-local-qa.sqlite; override NCG_QA_DB for a separate experiment. Stop with Ctrl-C; retain DB for restart. Never commit the DB/WAL or token. Use ONLY synthetic test inputs. The server cannot accept or publish results. This local token gateway is not production Auth/RLS.

## Implementation and constraints

- Unmodified pinned 5.0.9 engine and approved Phase 3 frame driver, clock correction, broadcast readouts, status model and reconstruction. One locally configured QA game and two fictional teams; no official NCG data, logos or schedule.
- SQLite WAL/FULL transaction for checkpoint, revisions, ordered typed source journal, committed analytic frames, receipts and outbox. Compare-and-swap on revision; exact retry receipt; pre-commit failure rollback and post-commit lost receipt recovery. Analytic replay only after commit. Recovery frames and resolved plays retained; no read-driven simulation. Period transition at outer checkpoint only (multiple transitions inside a large tick are not individually captured yet). Full production outbox worker/lease, hashes at revision level, typed correction payloads and historic run audit UI remain pending.
- One local scheduler at one second, original speed semantics, monotonic elapsed source. SSE version hints and bounded read-only fallback polling; no client extrapolation of football or GL. Server/master Zulu sampled independently. No SSE load/reconnect/browser timing certification. Process restart resumes last stored checkpoint; the short local server does not reconstruct downtime or run a cloud deadman.
- Eight Chairman rendering areas, six Public rendering areas, single shared scoreboard. Chairman-only next TV eligibility and break countdown. Team Status (4 × 2); field/selected committed play and alternative schematics. 27 keyed team statistics each; source-based safe subset; fumble movement/OT punt displacement can be BLOCKED; scoring summary reconciles play points against scoreboard, but full independent original scoring-ledger linking and complete OT edge-case stat matrix pending. Drive ledger explicitly BLOCKED. WP explicitly BLOCKED; no synthetic prior/probability supplied.
- Functional local command path: launch, prelaunch quarter length, AUTO/ON AIR, 5 speeds, pause/resume, delay/resume, edit begin/cancel/partial correction (clock, possession, spot, down/distance, TOs), OT timeouts, manual end, lock/unlock, same-seed restart. QA official accept/publish denied. Prelaunch weather, deadman, manual score and period editing, reopen, new seed, production roles, official lifecycle integration, and complete parity audit not wired. No production lock/accepted results exposed.
- Eager full current-run play snapshots simplify this vertical slice. Per-revision/per-second compressed server cache reduces repeated processing, but 250 simultaneous local GETs still show high latency; avoid treating this implementation as final fanout design. Browser play selector supports all currently returned plays; no full reconnect cursor, browser focus/scroll continuity, actual mobile Safari or real desktop browser test yet. Mobile has textual fallback and contained horizontal SVG scroll; not the final approved mobile design.
- Browser content and PDF share the same read-only SVG renderer. HTML buttons, login, selection and edit form are interactive in the local browser; PDF is an exact view rendering, not a screenshot of browser chrome or interactive UI. PDF is generated from committed QA state, not invented display scores.

## QA and rollback

```sh
node qa/integration-probes.mjs
node qa/export-views.mjs /tmp/ncg-view-export
python qa/export-pdf.py /tmp/ncg-view-export /tmp/ncg-views.pdf
```

14 named local integration groups, including full stock-versus-wrapper normalized state/football history equality of one completed game (128 resolved plays; 35–14 test score; GL 8661 synthetic sec), rollback, duplicate receipts, auth, public denial, recovery and 250-request loopback burst. See raw qa/integration-results.json. Local burst p95 not an approved commit-to-render metric; performance gate remains open. Previously recorded Phase 3 paired 104-game and five-speed/chunk regression unchanged. Real-browser test unavailable; desktop/mobile interaction NOT TESTED. Complete release gate review is not certified.

Rollback: stop local server; retain SQLite checkpoint/audit and export; revert only this isolated candidate by an additional reviewed commit or check out parent for prior Phase 3 files. No shared engine, existing release deployment, Supabase schema, GitHub Pages route or SEUD changed. Hosted QA requires separate approval, resource feasibility and isolation verification.
