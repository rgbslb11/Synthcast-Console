# GameCast 5.0.9_NCG — National Championship standalone release plan

**Status:** PLANNING ONLY • 2026-12-31  
**Branch:** `release/gamecast-v5.0.9-ncg`  
**Pinned gameplay source:** `release/gamecast-v5.0.9-qfg` @ `54befadd0d562bc254f5181e6fea0554486d5ff0`

## 1. Mandate and protected scope

Deliver one championship game as a standalone authenticated Chairman Console and a read-only Public GameCenter, with smooth gameplay, a committed play-by-play and drive ledger, statistical rollups, live win probability (WP), and explainable in-game analysis. Both surfaces share one authoritative game state; neither browser generates plays or outcomes.

Neither the final matchup, ratings, identities, game ID, schedule, carriage, venue, HFA, weather, seed, quarter length nor special timing inputs are locked by this plan. Await Chairman-approved championship manifest. No production merge, publication, deployment, scheduler activation, schema creation, data ingest or official result change is authorized by this planning commit. Preserve QFG, BG, CFP12, FCS, existing sessions, all prior releases, and any semifinal release.

## 2. Verified baseline and limitations

The repository master router and procedures 04 (mathematical/probability) and 05 (integrated UI/engine) were loaded in full from the pinned QFG ref. Historical attached project snapshots describe 4.2.2/4.3.1 and are not the current postseason source.

- QFG head: 54befadd0d562bc254f5181e6fea0554486d5ff0. BG head: 2814abbf0487e14a1ef26f4db9b43d480e633fa9 (later board expansion).
- Git blob equality between QFG and BG: shared runtime engine `release-assets/v5.0.9/backend/runtime/engine.mjs` (1b3eb81a8654babfaf2814518f02836d0eb28d04); shared timing `game-timing.mjs` (86053afbd3efa054e38f5127b3db5db5b547faeb).
- The actual ACTIVE QFG Chairman function v1 and BG Chairman function v2 contained exact-text matches to these two GitHub modules. This verifies the retained source, not the behavior or all deployed functions. Reconfirm current lineage before build/final release freeze.
- The QFG runtime imports the shared 5.0.9 engine, has distinct public/Chairman/scheduler boundaries, session namespace and release control; schema and runtime source hard-code the four-game board. NCG needs an independent one-game contract, not a rename of QFG or a mutation of its sessions.
- Read-only database catalog inspection found the QFG and BG schemas (seven tables each) and v510 reporting schema (13 tables); no NCG schema was found. No database changes made.
- QFG public projection deliberately strips internal history and RNG/private state; full public play-by-play must be a new allowlisted read projection, never raw operator state. QFG condensed UI currently uses a 4.5-second read poll.
- The 5.1 reporting and probability code is present; its historical QA documents identify incomplete gates. Assess and port compatible reporting/observer components only after an API/semantic parity audit, not the alternate Week 14 gameplay runtime. Do not assume its WP is production-certified.
- Existing workflow push filters in the pinned tree target specific branches, not this NCG branch. No NCG publishing workflow is included.

## 3. Proposed surface and architecture

```
Chairman (authenticated commands)
     |                 Public GameCenter (read-only)
     v                 ^
NCG command API        | NCG versioned public projection
     |                 |
authoritative 5.0.9 engine -> atomic committed state + event ledger
     ^                 | -> reporting/drive/box score projection
NCG-only scheduler     | -> WP/analysis observer + immutable history
                       + -> durable latest revision, cursor and replay
```

Proposed isolation: independent NCG release ID, schema/migrations, scoped RPCs, scheduler/job and signing boundary, browser storage/auth binding, run/session namespace, QA/prod identity, read-only public endpoint, protected operator commands, separate GitHub Pages route overlay. Existing project infrastructure is a candidate, but physical QA isolation versus a dedicated schema/project must be decided before any write or hosted QA. Deny all cross-release and cross-session writes. Keep public routes separate and do not replace prior Pages artifacts. Production activation and QA/prod promotion require separate approval.

Proposed paths (not provisioned): `release-assets/v5.0.9-ncg/`, `public/cfp-ncg/chairman/`, `public/cfp-ncg/public/`. No live URLs exist yet.

## 4. Chairman Console — single-game command center

1. Pregame: matchup/approved logos, kickoff, venue, network, seed/run identity, locked inputs and rating provenance, pregame WP, readiness and launch guards.
2. Live field: scoreboard, quarter-by-quarter/OT lines, possession, 100-yard field, down/distance, field position (OWN/OPP), timeouts, football clock, separate GL and Master Zulu.
3. Controls: retain Launch, AUTO/ON AIR, authorized speed controls, Pause/Resume, Delay/Resume, timeout and correction controls, FinalPending/Lock/Unlock/Accept and authorized recovery. No duplicate tab commands; disable while pending and show authoritative response.
4. Play-by-play: most recent committed play, chronological drive selection, event context before/after snap, scoring, penalties, reviews, turnovers, special teams, OT; distinguish resolved football from timing/control events.
5. Statistics: scoreboard rollup, full team box score, drive summaries and possession chronology; derive from a single normalized committed ledger and flag contradictions/missing values.
6. Probability: frozen pregame prior, current WP, immutable history, change per resolved play and key turning points. Observer-only: no change to gameplay RNG, scores or decisions.
7. Analysis: score/clock/possession context, scoring drives, efficiency, conversion/turnover trends, momentum explanations anchored to recorded events (descriptive not causal or predictive beyond the approved model).
8. Operations: live freshness, backend revision, recovery cursor, scheduler status, command receipts, run lineage, correction evidence and export/audit controls.

## 5. Public Console — championship GameCenter

- Read-only, no login or operator actions. Dedicated event-focused view instead of a multi-game board.
- Scoreboard, approved team identities/logos, records, quarter-by-quarter and OT scores, live field/possession/down-distance/TOs and clock, clear status/freshness.
- Live play-by-play and drives with latest-play highlight; drive navigation remains stable on updates.
- Comparative statistical rollups, detailed box score, scoring summary and time of possession.
- WP graph and key swings using the same observer record as Chairman, with model/version provenance and BLOCKED on material correction per governance; no hidden RNG, seed, credentials, private audit data or raw engine history.
- Compact desktop 1920x1080 game center plus responsive Mobile Safari; preserve readable field and scoreboard hierarchy; stable focus, no full-page reload per play.
- Final display from official acceptance state; no automatic publication/SEUD promotion.

## 6. Data and control contract — before coding

Freeze release/game/run IDs, input revision, state version, committed event sequence, schema/projection/model versions and exact event classifications. Candidate: adapt GC-STATS-1 (17 scoreboard fields, 27 team-stat fields, 22 play attributes, 2 possession features, 1 WP feature) after verifying exact NCG availability and semantics; document approved additions and unavailable values separately. Use allowlisted public payloads, cursor-based incremental committed events, gap detection, monotonic updates, versioned snapshots and bounded replay. Missing/contradictory evidence is explicitly BLOCKED, never inferred.

Commands: authenticated + scoped operator role, expected state version, idempotency key, server validation, transactional commit, durable receipt and notification. Duplicate/retried commands return the original receipt and cannot reroll football. Poll reads never advance or mutate football state. Scheduler owns autonomous progression; reject wrong release/session/version. Recovery restores the exact pending situation, replays missing revisions, does not double count, and exposes stale/reconnecting status. Authoritative edits freeze football while GL continues, retain committed history and use continuation run identity when required. Public users cannot invoke writes. Protect accepted/locked results and prevent QA data from official promotion.

## 7. Probability and analysis boundary

Separate observer from gameplay; compare candidate 5.1 capture, observer, pipeline/store, reporting normalization and UI model with current 5.0.9 event contracts. Before implementation specify approved WP prior inputs, model/version, clock/score/field/possession/timeout/observed performance features, boundary behavior, calibration evidence, update cadence, OT handling, correction blocking, and how final state is represented. Pregame prior freezes at launch per prior approved framework; live observer captures resolved events with immutable source revision and sequence. Material Chairman override blocks unsupported live WP; never fabricate or silently recompute the past. Keep public and Chairman projection aligned. No mathematical retuning or model choice approved by this plan.

## 8. Delivery sequence and evidence gates

| Phase | Work | Exit |
|---|---|---|
| 0 | Branch and plan | Pinned source, protected scope, scope choices documented |
| 1 | Source/contract audit | Map exact 5.0.9 state/event fields to reporting, probability and UI; identify unavailable data and compatibility; review current lineage |
| 2 | Chairman design review | Approve two layouts, read/command contract, timing and probability model decisions; approve isolation |
| 3 | Isolated one-game vertical slice | Local QA only: launch → play → persist → projections → both clients; no production writes |
| 4 | Dedicated consoles | Controls, field, ledger, stats, WP, explanation, resilient realtime delivery and recovery |
| 5 | Isolated regression and resilience QA | Deterministic, distribution, correction, OT, disconnect/retry and device tests; prove prior-release non-interference |
| 6 | NCG input lock | Official participants, game ID, ratings source/version, neutral-site/HFA, timing/quarter mode, venue/weather/carriage and logos; validate exact 1 game / 2 teams / 6 rating values |
| 7 | Dress rehearsal | QA full regulation and OT; verify command response, latency and recovery, correct projections and result lifecycle; rehearsal outputs QA_ONLY |
| 8 | Release approval | Chairman approves evidence, separate deployment and activation; monitor and retain rollback |

All 12 release gates currently NOT TESTED: (1) engine/state integrity; (2) fixed-seed regression; (3) multi-seed distribution; (4) full-board/load (NCG one-game plus explicit coexistence test); (5) poll/chunk invariance; (6) 1x vs 50x invariance (and retained supported speeds); (7) persistence/versioning; (8) Chairman UI; (9) Public UI; (10) Mobile Safari; (11) existing-session compatibility/non-interference; (12) Chairman acceptance. Source matching is a provenance witness only. Additional acceptance: every committed play appears exactly once, stats reconcile to the ledger, synchronized scoreboard revisions, WP histories survive reconnect, public access cannot mutate state, QA cannot publish, and an interrupted command cannot re-execute a committed play. Set measurable latency/freshness targets during design review, measure rather than promise. Do not run broad cloud load against live releases.

## 9. Decisions pending

- Approve isolation topology and exact NCG runtime/session namespace before provisioning.
- Approve UI information hierarchy and detailed operator controls; preserve existing semantics.
- Approve WP observer model, update cadence/eligibility, timing and correction/OT semantics after evidence review. Retain currently approved postseason timing unless distinct championship timing is explicitly approved.
- Lock actual championship manifest only when authorized; no guessed teams or ratings.
- Authorize release and production activation separately after all relevant gates pass.

Rollback of planning: leave the branch unused or revert only this document. Future runtime rollback: independently disable NCG writes/scheduling, preserve committed history, withdraw only NCG route if approved; never roll back QFG/BG/FCS or accepted results.
