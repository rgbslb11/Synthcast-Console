# GameCast 5.0.9_NCG — Phase 2 design review and approval register

**2026-12-31 · DESIGN COMPLETE / AWAITING CHAIRMAN ACCEPTANCE OF SPECIFICATIONS**

Scope: a standalone authenticated NCG Chairman Console + public read-only GameCenter, detailed committed PBP, statistics/drives, realtime probability and analysis. Preserve the existing 5.0.9 gameplay engine byte-for-byte. The user authorized preparation of all five approval packages. Do not interpret this as production activation or approval of untested model/calibration or infrastructure spending. The exact NCG game manifest is unavailable until Chairman-approved finalists, source ratings and event details are locked.

## 1. Approved-for-review packages (5/5)

| Package | Specification | Recommended decision |
|---|---|---|
| 1 — UI | [Console design](01-CONSOLE-DESIGN.md); [Chairman static fixture](design/review/chairman.html); [Public static fixture](design/review/public.html) | One compact 1920×1080 operations center and a read-only public game center; responsive stack/field, explicit mode/status, no working controls in design fixture |
| 2 — Data contract | [Authoritative contract](02-AUTHORITATIVE-CONTRACT.md); [69-item inventory](contract-inventory.json) | Immutable typed event ledger, exact one-game scoping, atomic receipts and outbox; import original 5.0.9 engine unchanged with a passive 1-second boundary observer |
| 3 — WP | [Win probability specification](03-WIN-PROBABILITY-SPEC.md) | Exact-context independent QA simulation prior, deterministic calibrated stage-specific regulation/OT observer, immutable per-play observations and blocked correction policy |
| 4 — Statistics | [Statistical accounting](04-STATISTICAL-ACCOUNTING.md) | 27/27 legacy rows, full OT SERIES/try classification; net punt displacement from adjudicated field, strict correction blocks, no synthetic player/penalty details |
| 5 — Infrastructure & QA | [Isolation, delivery and release gates](05-ISOLATION-DELIVERY-QA.md) | Separate QA and production projects in the existing organization in principle, pending quota/cost/authorization; bounded realtime/read recovery and measurable targets, 12 release gates |

Design fixtures contain fictional QA teams and probabilities, no authoritative data or gameplay. Open HTML files locally with shared CSS/JS; no GitHub Pages preview exists because no publishing is authorized. Static review artifacts are not an operational build.

## 2. Baseline & governance

Source ref at start: `86813296a5935e604b0aec78334f95d8bb0e46d0` on release/gamecast-v5.0.9-ncg. Loaded AGENTS.md, docs/operations/prompts/GAMECAST_MASTER_ROUTER.md, 04_MATH_PROBABILITY_ENGINE.md and 05_INTEGRATED_UI_ENGINE_FEATURE.md in full. Reviewed Phase 1 audit, plan and contract inventory. Reverified active QFG Chairman function v1 and BG Chairman v2 exact-text equality to all five Git source modules:

| Imported source | Git blob |
|---|---|
| release-assets/v5.0.9/backend/runtime/engine.mjs | 1b3eb81a8654babfaf2814518f02836d0eb28d04 |
| release-assets/v5.0.9/backend/runtime/game-timing.mjs | 86053afbd3efa054e38f5127b3db5db5b547faeb |
| release-assets/week14/backend/runtime/power.mjs | 84119ab8d819d8de0afa4e8556ac56f7e1ffcff6 |
| release-assets/week14/backend/src/weather.mjs | 51a529903c98fa3248921fb1683d2c481ad9ea32 |
| release-assets/week14/backend/src/deadman.mjs | 2ffc19c739ba2029d265e789ba9f28c08cfb4323 |

Preserve original game rules, calibrated strength/TEAM/OFF/DEF parameters, seeded RNG draw order, HFA/weather, regulation/OT behavior and timing, clocks and result lifecycle. NCG release wrapper/observer/projections are separate. Shared engine instrumentation or a copied modified gameplay engine is **not** approved; if safe observation without changing engine is not possible, stop for further design decision. QFG/BG/FCS/semifinal/previous routes and existing sessions untouched. No schema, cron, endpoint, game inputs or production data modified. No SEUD publication.

## 3. New feasibility evidence, not release certification

The retained engine can be observed without code edits via the proposed 1-second boundary driver. Exact pinned scratch copies of current engine/timing source confirmed by Git blob hashes. [Probe](qa/phase2-observation-feasibility.mjs); [full 26-fixture results](qa/phase2-feasibility-results.json). Run from repository root with Node 24: `node release-assets/v5.0.9-ncg/phase2/qa/phase2-observation-feasibility.mjs`. Independent dummy QA team ratings/seed fixtures only. Compare bulk advancement vs one-second steps across 2 quarter modes × 3 strength pairings × 4 seeds (24) and 2 forced OT-start fixtures. Ignore only wall timestamps in equivalence hash (masterZulu, createdRunAt, completedAt, launchedAt, archivedAt), preserve all football state/records/RNG. Evidence:

- 26/26 exact normalized complete football state/history matches.
- 26/26 resolved-play count matches; max one resolved play per one-second step.
- Four fixtures included overtime; two explicitly forced tied OT start for coverage.
- This establishes feasibility in narrow tested fixtures, not general speed/chunk/clock/command/database invariance or performance across hosting configuration. No runtime implementation added. Phase 1 probes 14/14 historical audit results remain separate.

Static review HTML parser checks: Chairman 7 unique section anchors, 2 linked local resources, 17 controls disabled; Public 6 anchors, 2 linked local resources, 0 buttons; no forms or external resources; local JS syntax PASS, no fetch/XHR/WebSocket/EventSource calls; both static responsive breakpoints present. 69/69 inventory verified with exact 17/27/22/2/1 group counts. Local browser rendering was BLOCKED: system Chromium wrapper points to missing executable, bundled Playwright browsers unavailable and WebKit requires display. No visually rendered screen certification or screenshots claimed. Actual desktop and Mobile Safari testing deferred to Phase 5; static mockup content must be reviewed by Chairman.

### Chairman-requested broadcast timing addendum

Source branch head at addendum start: `0c1a3180dedc3c976bf181992112a21f484d8edd`. Loaded repository AGENTS.md, master router and complete 05_INTEGRATED_UI_ENGINE_FEATURE.md. Inspected the pinned 5.0.9 timing/engine source (commercial eligibility, startPostseasonBreak, advanceGame, finishPeriod, project). Two additional Chairman-only readouts are required: next commercial window countdown/eligible-wait state and actual TV-return/break countdown. Normal TV windows open at scoreboard thresholds and require an eligible stoppage; two-minute has special existing handling. Break countdown is authoritative breakSeconds with breakLabel, not elapsed GL or Master Zulu. No changes to TV slot counts, eligibility, durations, game timing, public UI, game mechanics or prior releases. The legacy 69-item inventory remains intact; two new readouts are separately counted. Mockup shows an explicitly fictional active break. Static checks: 69 legacy entries remain 17/27/22/2/1; two separate additions, each label once, all 17 existing controls disabled. Narrow local read-only source probe: exact timing blob 86053afbd3efa054e38f5127b3db5db5b547faeb (git hash-object); 10/10 assertions passed for Q4 sample window threshold (331 vs 330), 72 football seconds, ineligible normal play, active-break guard, two-minute, commercial and halftime duration, unchanged query input. This checks existing helper behavior, not a new live projection. No runtime, API, browser-render or production test claimed; acceptance and implementation included in Phase 3/5 gates. See packages 1, 2, and 5.

### Chairman clock and performance direction; team status proposal (2026-12-31)

Chairman has approved the live performance standards in package 5 and requires working scoreboard clock and Game Length. Verified branch baseline `decfa6da960b73bdec17b1b56b3be0573034eaec`; read AGENTS.md, master router, complete 04, 05 and (for found defect) 02 procedures. All five pinned source blobs verified in scratch. [Clock probe](qa/clock-source-probes.mjs) and [results](qa/clock-source-results.json): 17/18 local scenarios passed, one P1 post-final edit GL inflation reproduced (8000 → 8030 s). No repair or deployment; live command-storage path NOT VERIFIED, remaining release gates NOT TESTED. Package 5 contains proposed NCG-only authoritative guard for approval. Clock, game length, and timing/freshness must satisfy explicit release gates; all actual NCG live metrics untested. [Team Status Bar proposal](TEAM-STATUS-BAR-PROPOSAL.md) is a separate design option, not a sixth approval package or approved implementation. Four team indicators are separately scoped; no mathematical or gameplay changes approved; no new live data or integration claimed.

## 4. Design choices needing Chairman acceptance

1. Compact light-grey shell/dark score strip; fixed away-left/home-right field; exact 8 Chairman and 6 public areas, complete desktop/mobile review.
2. NCG-only 1-second observation adapter using stock engine, typed journal, versioned read contracts and atomic transactional writer; no shared gameplay change. If feasibility tests fail outside narrow fixtures, BLOCKED.
3. Approve candidate calibrated model and independent seed/validation/OT methodology (12,000 prior + minimum 20,000 development games, extra independent OT sampling as required); thresholds and efficiency feature ablation are proposed, not achieved. No WP coefficient/probability or final context approved today.
4. Approve net punt = adjudicated displacement, eligible standard scrimmage with full OT series and separate tries, sticky correction handling; no change to football results or prior releases.
5. Approve proposed NCG isolated QA/production projects in principle (subject to current capability, quota/cost and provisioning authorization) and fault/recovery/rollback plan; delivery/service targets approved by Chairman on 2026-12-31; exact actual production activation requires separate approval.

On acceptance, proceed only with Phase 3 local one-game vertical slice using placeholder QA manifest, retained source, explicit QA flag and no live credentials. No deployment or real official result. Leave final matchup, ratings, logo, venue, schedule/network, quarter mode, weather/context and WP artifact lock until actual authorized inputs. No P0/P1 issue may be ignored: all Phase 1 findings mapped to these packages. All 12 operational release gates remain NOT TESTED. Rollback: revert Phase 2 design/review/probe additions on NCG branch only; no cloud restore needed.

## 5. Chair approval and scoped local implementation follow-up (2026-12-31)

Chairman authorized final-origin edit GL correction and mathematical design/implementation of all four Team Status indicators. See [Phase 3 local status](../phase3/PHASE3-LOCAL-STATUS.md), [model definition](../phase3/TEAM-STATUS-MODEL-v1.md), [regression evidence](../phase3/qa/local-slice-results.json) and [field chart proposal](../phase3/FIELD-CHART-PROPOSAL.md). The stock-engine Phase 2 regression is historical evidence, not a failed NCG driver result: local final-origin edit guard passed 30-second regression and retained active-edit semantics; no shared engine modification. 18/18 local test groups, 104/104 paired complete games; all five pinned source components unchanged. Full Phase 3 backend, durable integration, verified browser/mobile, live performance gates and production acceptance remain NOT TESTED. The play chart's confirmed play facts and explicitly schematic possible routes are separated; actual direction/formation/air yards BLOCKED. No deployment.
