# GameCast 5.0.9_NCG — Phase 1 source-to-contract audit

**2026-12-31 | Status: PHASE 1 AUDIT COMPLETE; implementation blocked pending Phase 2 approval.**  
Inspected branch `release/gamecast-v5.0.9-ncg` at `51d2043d9a05e648b13ebd907d7636cad1c4a565`; parent QFG `54befadd0d562bc254f5181e6fea0554486d5ff0`. No application edits, migrations, deploys, live game activity, rating or schedule changes. The only proposed work in this audit is NCG. Loaded AGENTS.md, GAMECAST_MASTER_ROUTER.md, 04_MATH_PROBABILITY_ENGINE.md and 05_INTEGRATED_UI_ENGINE_FEATURE.md in full at the inspected ref. Dispositions below are **observed source facts / code-derived conclusions / isolated fixture results / design recommendations** as indicated.

## 1. Verified engine and infrastructure

**Observed:** ACTIVE QFG Chairman function v1 and BG Chairman function v2 both contain exact-text matches to the following five pinned Git files (all 5/5 matched in each function):
 
| File | Git blob SHA |
|---|---|
| release-assets/v5.0.9/backend/runtime/engine.mjs | 1b3eb81a8654babfaf2814518f02836d0eb28d04 |
| release-assets/v5.0.9/backend/runtime/game-timing.mjs | 86053afbd3efa054e38f5127b3db5db5b547faeb |
| release-assets/week14/backend/runtime/power.mjs | 84119ab8d819d8de0afa4e8556ac56f7e1ffcff6 |
| release-assets/week14/backend/src/weather.mjs | 51a529903c98fa3248921fb1683d2c481ad9ea32 |
| release-assets/week14/backend/src/deadman.mjs | 2ffc19c739ba2029d265e789ba9f28c08cfb4323 |

Shared runtime constant ENGINE_VERSION is GC-CCG-V5.0.9-RC1; the QFG operational API identity is GC-5.0.9.QFG. NCG needs its own **release identity** and separately pinned **gameplay lineage**, not a change to the shared runtime constant or its RNG streams. Historical project snapshots from September are superseded by these witnesses for the present task. Source match is not simulation certification or proof that every deployed function matches. Reconfirm lineage before launch.

**Observed:** QFG deploy-time input artifact: four games/eight unique participants, 121 rating rows, eight of eight participant TEAM/OFF/DEF records present, all four PLAYOFF and neutral. Its game objects include game id, bracketSlot, round, bowl, network, away/home names, seeds, records, neutral, gameType, kickoffOrder, carriageOrder, date, dateLabel, kickoff and kickoffZulu. They do **not** supply awayCode, homeCode, canonicalWeek or venueName. NCG inputs are not locked: exactly one game, two distinct canonical team IDs, six approved rating values, authoritative records/logos, official kickoff/carriage, neutral/HFA, venue/weather, quarter length, explicit timing profile, data revision/hash. Use deploy-time manifest; no private ratings or slate copied into this branch.

**Observed live read-only catalog:** gamecast_qfg.sessions holds state JSONB / state_version / last_advanced_at, events holds event_id, session_id, state_version, event_sequence, event_type, game_id, actor_id, payload, created_at; requests holds idempotency key, request hash, committed state version and response; release_control holds writes_enabled. gamecast_v510_w14 has immutable source_commits (games/events and commit timestamp), source_heads, wp_heads, wp_records, wp_priors, and wp_progress. No gamecast_ncg tables found in inspected catalog query. Production state values were not read. No cloud writes.

### 1.1 Gameplay equations and protected behavior (source, not new tuning)

- engine.mjs lines 216–226: raw strength edge for offense t, e_raw = clamp[-0.45,0.45]((0.62(OFF_t−DEF_opp)+0.38(TEAM_t−TEAM_opp))/scale + HFA), scale = max(1, average absolute values of those four ratings). HFA addend ±0.006 for non-neutral, zero neutral. Effective e = clamp[-0.60,0.60](2e_raw). The declared 2.66-point target is not itself an additive score term in this function. Do not change rating values, scale or neutral flag.
- Lines 203–215, 226–236, 275–304: strategy depends on quarter, score, clock, spot, down/distance and TO. Base pass rates NORMAL .50, FOUR_MINUTE .28, TWO_MINUTE .74, DESPERATION .86, END_HALF .66, FG_MANAGEMENT .58, KNEEL 0. Existing late lead adjustments and weather adjustments preserved; trailing Q4 under 120 seconds with ≤1 TO has pass floor .90. Keep field-goal priority, late game, timeout, kneel and fourth-down decisions unchanged.
- Lines 306–373: seeded play generator. Sack threshold clamp[.02,.10](.065−.04e), interception clamp[.006,.055](.025−.025e), completion clamp[.44,.82](.62+.18e), with weather adjustments as coded and mutually exclusive interval tests. Run fumble clamp[.004,.03](.014−.01e). Explosive pass base .12+.08e; FG base clamp[.45,.96](.90−max(0,d−35)×.018+.25e), d=117−fieldPos. Preserve draw order and bounds, including independent opening-toss stream. Do not retune or create a second football simulator.
- Lines 379–469 and 649–758: committed resolution and timing are separate, with pending snap/POST state. 600-second quarters default, 900 permitted prelaunch; supported speeds 1,4,10,20,50 AUTO. GL includes play, breaks, delay/edit/pause; TOP accounts regulation football clock only; Master Zulu is never a football clock. PLAYOFF timing is 210-second eligible commercial windows, 90-second team timeout, 1,650-second halftime. Four window slots Q1, three Q2, four Q3, four Q4 plus official two-minute slots in Q2/Q4; slots are conditional on eligible stoppages, not a forced count. Regulation 7-point TD abstraction, existing safety/goal-line/punt rules and overtime rules (OT series, try progression and later alternating two-point tries) remain unchanged.
- Lines 495–619 and 637–647: OT source retains round, series, phase, tryKind, firstOffense, field, one-timeout allotments and untimed play records. Source timing and rule choices are protected. NCG timing change is not authorized. Calibration/population targets from prior documentation are historical; no fresh calibration distribution certified in this audit.

## 2. Architecture impact — exactly eight layers

| Layer | NCG scope |
|---|---|
| UI | NEW standalone Chairman and read-only public game center; same projection revision; separate operator tokens and controls. |
| API | NEW one-game command/read boundaries with allowlisted play/drive/stat/WP cursor endpoints, release/run checks; no raw private history exposure. |
| Session management | NEW explicit release/game/input/run identity, QA/prod separation, isolated storage keys and grants; no cross-release writes. |
| Game state | RETAIN authoritative gameplay; proposed additive passive resolved event/correction evidence contract requires approval. No score, timing or lifecycle redesign. |
| Simulation engine | OUT OF SCOPE gameplay logic, probabilities, seed streams, ratings, strategy, timing and HFA. Instrumentation only if needed, approved and proven non-interfering. |
| Mathematical model | WP OBSERVER ONLY: inspect legacy estimator; proposed new calibrated observer needs separate model specification/approval. No gameplay retuning. |
| Database | NEW isolated schema/project decision, append-only event journal, immutable source/checkpoint/receipts, read projections, WP history and kill switch. No existing schema mutation. |
| Realtime + recovery/replay | NEW monotonic versioned delivery, cursor, bounded catch-up, gap detection, idempotency, same/new/continuation run lineage. Scheduler writes, clients read. |

## 3. Source event and identity contract (proposed)

Observed engine history:
- score(): {masterZulu,gl,period,team,points,source}; SIM score record precedes a resolved scoring play; MANUAL scoring triggers correction evidence.
- Regulation applyPlay(): {masterZulu,gl,period,clock,team,desc,yards,strategy,preSnap:{down,distance,fieldPos},adjudicated:{possession,fieldPos,down,distance,points},score:[away,home],optional ruling/originalDescription/scoringTeam/freeKick/weatherAudit}.
- recordTiming(): {masterZulu,gl,period,clock,ruling, … fields}; COMMERCIAL_TIMEOUT with slot/reason/duration and TEAM_TIMEOUT with team/duration. These are **not** snaps or scoring records. Reviews/injuries may trigger a commercial; engine does not generate discrete review/injury outcomes on its own.
- OT resolveOvertimePlay(): resolved event with period=OT/2OT/etc, clock=0, overtimeSeries, ruling, preSnap, adjudicated, optional scoringTeam/overtimeReturn. It calls finishOvertimeSeries before saving the event: post-state can refer to the next series/round rather than terminal play spot. Extra point and two-point try require explicit categories. Regulation kickoff/XP are largely abstracted: do not invent independent events, players, penalty yardage or return stats.
- QFG baseline-operations.advance takes history length before engine.project, then emits V508_ADVANCE and newly sliced V508_FOOTBALL_RECORDs; deadman launch separate. Commands emit V508_* audit records. QFG SQL commit_state updates state and inserts events/receipts atomically with row lock/CAS; schema and code prescribe four games. Its raw resolved history is removed from both client read paths. No guarantee that a future NCG revision can be reconstructed play by play from current head alone.

**Recommended NCG contract:** typed journal record kinds RESOLVED_PLAY, SIM_SCORE, TIMING, CONTROL, PERIOD_TRANSITION, CORRECTION, RUN_TRANSITION; records carry releaseId, gameId, sessionId, originatingRunId, sourceRevision, sourceEventOrdinal, stable journal cursor, source schema version, source hash and time evidence. Distinguish one-based resolved play ordinal from raw event index and journal cursor. Preserve original run attribution if restart resets history or continuation retains prefix. Never rehash old plays under a new run identity; journal old source version immutable. A single transaction commits engine state, newly appended records, command receipt and observer outbox; projection from committed records only. Proposed passive post-play capture must carry **pre/post** timeouts, possession, clock, remaining period, field/down/distance and score at the adjudication boundary, applicable OT round/series/phase/tryKind and explicit transition reason. Additive capture must not read hidden pending outcomes, consume RNG, advance football, or change state transitions. Distinguish football resolution time vs database commit timestamp; use ordinal for ordering when timestamp ties within batch.

**Data access:** source raw records server-only; allowlist public and Chairman derived payloads independently. No seedHex, rngState, pendingPlay, private weather audit details, credentials, signing secret or edit snapshots in public data. Missing required data is BLOCKED, not zero. No player-level or penalty/return statistics without authoritative individual records. QA_ONLY prohibits accept/publish. Use separate production manifest lock and Chairman authorization.

## 4. Exact legacy inventory crosswalk

Preserve every GC-STATS-1 inventory item individually as a traceable requirement; NCG extension should be a new contract, not change existing consumers. DIRECT = authoritative source field exists (not yet implemented or QA-certified); ADAPT = normalization/identity/OT/derivation/semantics requires NCG work; BLOCKED = specific missing input or unapproved definition/model. All actual championship inputs remain pending. Counts: 17 + 27 + 22 + 2 + 1 = **69/69**; 27 DIRECT, 39 ADAPT, 3 BLOCKED.

### Scoreboard (17)

| # | Legacy contract field | Source readiness | NCG mapping / required treatment |
|---:|---|---|---|
| 1 | `noTeamLogos` | ADAPT | Legacy constant true; NCG needs explicitly approved logo asset/identity mapping. Keep this legacy row in crosswalk, not as a requirement to remove logos. |
| 2 | `awayTeamAndRecords` | DIRECT | game.away.name/record, entering-game manifest; blank record BLOCKED. |
| 3 | `homeTeamAndRecords` | DIRECT | game.home.name/record, entering-game manifest; blank record BLOCKED. |
| 4 | `awayTimeouts` | DIRECT | game.awayTimeouts; regulation 0–3 and OT 0–1; per-event observation needs capture. |
| 5 | `homeTimeouts` | DIRECT | game.homeTimeouts; same constraints, separate value. |
| 6 | `possession` | ADAPT | game.possession (0 away, 1 home, null prelaunch); old adapter nulls OT. Preserve OT series/try context. |
| 7 | `period` | DIRECT | game.activePeriod; 1–4, OT, 2OT…; never pendingPeriod=0/-1. |
| 8 | `scoreboardClock` | DIRECT | game.scoreboardSeconds; seconds remaining, OT untimed (display OT rather than a countdown). |
| 9 | `downDistance` | ADAPT | game.down and game.distance; old OT adapter blocks despite authoritative series and try state. Display try separately. |
| 10 | `fieldPosition` | ADAPT | game.fieldPos = offense-relative yards from own goal; map OWN/OPP and OT field; midpoint 50. |
| 11 | `scheduledKickoff` | DIRECT | game.kickoffZulu; locked NCG manifest pending. Separate from launchedAt. |
| 12 | `gameLengthClock` | DIRECT | game.glSeconds (elapsed seconds), distinct from football clock/master Zulu; retained engine behavior. |
| 13 | `network` | DIRECT | game.network from approved manifest; no inferred channel. |
| 14 | `weather` | DIRECT | game.weather allowlist and source snapshot; freeze at launch; NCG venue/weather not yet supplied. |
| 15 | `week` | BLOCKED | Old adapter reads canonicalWeek; deployed QFG input has round but no canonicalWeek. Require explicit NCG canonical phase key, not a guessed week. |
| 16 | `lineScore` | DIRECT | game.scores with both teams per period; validate period keys and scoring ledger separately. |
| 17 | `lastResolvedPlay` | ADAPT | Last normalized committed play, not game.lastPlay (which can be a control or timing message). |

### Team statistics (27)

| # | Legacy contract field | Source readiness | NCG mapping / required treatment |
|---:|---|---|---|
| 1 | `totalPoints` | DIRECT | Sum valid game.scores[period][team]; independent typed SIM score-ledger reconciliation; show authoritative score after correction. |
| 2 | `pointsByQuarter` | DIRECT | game.scores['1'…'4'][team]; explicit numeric quarter keys. |
| 3 | `pointsByOvertime` | DIRECT | game.scores['OT','2OT',…][team]; explicit OT keys. |
| 4 | `timeOfPossession` | DIRECT | game.teamTopSeconds[team], regulation football seconds; do not allocate GL/breaks or fabricate OT TOP. |
| 5 | `offensiveSnaps` | ADAPT | Count resolved eligible scrimmage snaps only (not teamPlayCount, which increments at generation). Define try exclusions. |
| 6 | `rushingAttempts` | ADAPT | RUN/FUMBLE_LOST/SACK/KNEEL resolved scrimmage categories per retained college rules; exclude tries. |
| 7 | `rushingYards` | ADAPT | Sum signed adjudicated rush/sack/kneel/fumble yards; bound goal line, OT series reset not a yardage endpoint. |
| 8 | `yardsPerRush` | ADAPT | rushingYards / rushingAttempts; null when denominator zero. |
| 9 | `rushingTouchdowns` | ADAPT | Eligible offensive rush TD count; exclude try points and defensive returns. |
| 10 | `passingAttempts` | ADAPT | COMPLETE/INCOMPLETE/INTERCEPTION, exclude sacks and tries per retained convention. |
| 11 | `completions` | ADAPT | Eligible COMPLETE events only. |
| 12 | `completionPercentage` | ADAPT | 100 × completions / passingAttempts; null when zero attempts. |
| 13 | `passingYards` | ADAPT | Sum credited completed-pass yards; cap at scoring goal line, exclude interception travel. |
| 14 | `yardsPerCompletion` | ADAPT | passingYards / completions; null when zero completions. |
| 15 | `interceptionsThrown` | ADAPT | Count eligible INTERCEPTION events; defensive return separate; exclude tries under proposed standard. |
| 16 | `totalOffense` | ADAPT | rushingYards + passingYards; no punt/FG/return mileage. |
| 17 | `yardsPerOffensivePlay` | ADAPT | totalOffense / offensiveSnaps; null zero snaps. |
| 18 | `firstDowns` | ADAPT | Eligible converted scrimmage events, excluding giveaway/safety/TOD/tries; legacy includes eligible TD. |
| 19 | `thirdDownAttempts` | ADAPT | Eligible scrimmage snaps with preSnap.down=3; do not count kicks/tries. |
| 20 | `thirdDownConversionsPercentage` | ADAPT | Made/attempted and 100 × made/attempted; null zero attempts. |
| 21 | `fourthDownAttempts` | ADAPT | Eligible scrimmage snaps with preSnap.down=4; exclude punts/FG/tries. |
| 22 | `fourthDownConversionsPercentage` | ADAPT | Made/attempted and 100 × made/attempted; null zero attempts. |
| 23 | `fumblesLost` | ADAPT | Count eligible FUMBLE_LOST category; not all possession changes. |
| 24 | `turnovers` | ADAPT | Interceptions thrown + lost fumbles, excluding turnovers on downs from standard giveaway count; disclose rule. |
| 25 | `punts` | ADAPT | Count resolved PUNT events, including touchback; not offensive snap. |
| 26 | `netPuntYards` | BLOCKED | 5.1 sums raw generated punt yards; 48 generated at own 60 yields opponent own 20 (20 yards field displacement). Chairman must approve net definition before reporting touchbacks. |
| 27 | `scoringSummary` | ADAPT | Typed scoring events only, reconcile period/team points and associated play IDs; include OT try/defensive scorers; exclude timing/commands. |

### Play attributes (22)

| # | Legacy contract field | Source readiness | NCG mapping / required treatment |
|---:|---|---|---|
| 1 | `sequence` | ADAPT | One-based normalized play ordinal from immutable run-aware journal; distinct from source event index. |
| 2 | `possessingTeam` | DIRECT | history.team = acting offense (0 away, 1 home); distinguish from scoringTeam. |
| 3 | `period` | DIRECT | history.period; canonical 1–4/OT labels; do not infer from state after subsequent play. |
| 4 | `resolutionClock` | DIRECT | history.clock in seconds; 0/untimed OT, not pre-snap clock. |
| 5 | `gameLengthTimestamp` | DIRECT | history.gl seconds, resolution point; not wall timestamps. |
| 6 | `preDown` | DIRECT | history.preSnap.down; OT TRY separate context. |
| 7 | `preDistance` | DIRECT | history.preSnap.distance; keep engine semantics. |
| 8 | `preFieldPosition` | DIRECT | history.preSnap.fieldPos, offense-relative yards. |
| 9 | `description` | DIRECT | history.desc; preserve as supplied by engine, allowlisted text. |
| 10 | `originalDescription` | ADAPT | history.originalDescription if present, otherwise only known wrapper removal or exact original source text; do not fabricate in OT. |
| 11 | `rawYards` | DIRECT | history.yards = generated signed yards, not necessarily credited offense or traveled punt distance. |
| 12 | `creditedYards` | ADAPT | Derive from classified event, pre-snap spot and adjudication; OT re-spot/return and tries require explicit boundary capture, not next-series field. |
| 13 | `category` | ADAPT | Explicit taxonomy: RUN, FUMBLE_LOST, SACK, KNEEL, COMPLETE, INCOMPLETE, INTERCEPTION, PUNT, FIELD_GOAL, EXTRA_POINT, TWO_POINT_TRY; separate outcome/ruling from category. Reject unknown. |
| 14 | `postPossession` | ADAPT | history.adjudicated.possession; OT may already reflect next series/round; label checkpoint type. |
| 15 | `postFieldPosition` | ADAPT | history.adjudicated.fieldPos; after turnover relative to new team; in OT may be next setup. |
| 16 | `postDownDistance` | ADAPT | history.adjudicated.down/distance; distinguish play-end from next-state setup in OT. |
| 17 | `pointsAwarded` | DIRECT | history.adjudicated.points; add scoringTeam and link separate scoring ledger, never double count. |
| 18 | `scoreAfter` | DIRECT | history.score away/home totals; verify running scoring prefix. |
| 19 | `ruling` | ADAPT | history.ruling or null; regulation safety, TOD, punt touchback; OT PLAY/FG/TD/defensive TD/turnover/try; timing rulings separate. |
| 20 | `strategy` | DIRECT | history.strategy; source enum, not inferred play-call intent. |
| 21 | `safetyFreeKick` | ADAPT | history.freeKick in regulation safety; engine abstracts next possession at own 25; OT safety has different semantics, don't invent kickoff. |
| 22 | `weatherAdjustment` | ADAPT | history.weatherAudit allowlist; missing means no recorded adjustment, not fabricated effect; restrict public detail. |

### Possession features (2)

| # | Legacy contract field | Source readiness | NCG mapping / required treatment |
|---:|---|---|---|
| 1 | `livePossessionTracking` | ADAPT | Current committed possession + event boundaries; close drive on possession change, halftime, final and OT series/try transition; exact drive duration BLOCKED until measured. |
| 2 | `interactive100YardField` | ADAPT | Map offense-relative coordinates to fixed away-left/home-right end zones; before/after possession flips, goal-to-go, OT spot/try, untimed display. UI is pure presentation. |

### Probability feature (1)

| # | Legacy contract field | Source readiness | NCG mapping / required treatment |
|---:|---|---|---|
| 1 | `favoriteWinProbabilityChart` | BLOCKED | Existing five-second illustrative model is uncalibrated, omits down/distance/TOs/observed efficiency and blocks live OT. Needs approved, calibrated observer, locked prior and immutable resolved-event observations. |


### Additive NCG-only fields for design approval

Proposed additions, not part of the 69 legacy inventory: releaseId, gameplayLineage/hash, inputRevision, canonical away/home team IDs and logos, event/record type, originatingRunId/continuation lineage, sourceRevision/ordinal/journal cursor, scoringTeam, OT round/series/phase/tryKind, pre/post TOs and clock, committedAt, availability per projection, data age, scheduler heartbeat, command receipt, WP model/prior version, observed-through cursor, calibration status. Use approved manifest for branding and canonical phase key. Propose field orientation fixed away left/home right; offensive progression depends on possession; preserve OWN/OPP semantics and do not invent field state before launch.

## 5. Findings and disposition (audit-only)

| ID / priority | Observed evidence / cause | Impact | Recommended test / correction; authorization |
|---|---|---|---|
| F01 P1 | QFG public and Chairman reads remove history; read-only UI polls 4.5s; no public normalized ledger. | Cannot provide full game center by exposing raw state. | Deny all private fields, verify same revision on both surfaces; new allowlisted journal/projection and cursor. Phase 2 contract approval. |
| F02 P0 | Legacy 5.1 normalizer treats non-play history as scoring only; postseason COMMERCIAL_TIMEOUT and TEAM_TIMEOUT become UNKNOWN_HISTORY_RECORD. Probes reproduced on full 10 and 15 min fixtures. | Direct port blocks stats/PBP during first eligible break. | Typed record discriminator, separate score/football/timing/control ledgers; full-game reconciliation. Phase 2 approval. |
| F03 P0 | Legacy normalizer refuses every OT snap and point=1 score record; fieldState/scoreboard hide OT. Source has OT records and live spot, but adjudicated after series changes. | Championship cannot deliver OT stats and field with direct port. | OT1 series, XP, OT2 2PT, OT3+ alternating tries, return TD/safety/TOD, untimed TO/end coverage; distinguish try vs scrimmage and end-spot vs next setup. Phase 2 approval. |
| F04 P1 | Engine increments teamPlayCount during generatePlay, before resolution; fixture 1 generated / 0 resolved. | Counter unsuitable for committed offensive snaps, kicks/tries may affect denominator. | Count normalized eligible resolved scrimmage events, test discarded pending plays and correct college accounting. Approve coverage semantics. |
| F05 P1 | Touchback probe generated 48 punt yards from offense own 60, flipped to opponent own 20; 5.1 stats reports 48 net vs 20 displacement. | Raw/net ambiguity. No gameplay defect claimed; do not change punt outcomes. | Approve adjudicated net displacement definition and fixtures ordinary/touchback; alternatively label engine-generated punt yards. Chairman decision. |
| F06 P1 | Existing QFG history record lacks per-play TOs and full post-state; one 150s batch resolved six plays. 5.1 Week14 index appends WP captures after ops.advance; pipeline persists special events and latest sampled revision every five seconds, rather than each resolved play. | Cannot reconstruct immutable per-play WP from end-of-batch state. | Passive same-boundary capture and transactional outbox. Verify no RNG/football diff across chunks/speeds, retry/recovery; explicit contract approval. |
| F07 P0 | GC-WP-ILLUSTRATIVE-0.1.0 is calibration DEFERRED, ignores down/distance/TO/observed efficiency and returns OT unavailable. Probe showed identical probability for differing critical situations with same score/time/possession and field. | Cannot claim calibrated championship realtime WP covering regulation and OT. | Approve source/prior and fit/test independent versioned state-conditioned observer; otherwise label illustrative and OT BLOCKED. Mathematical approval required. |
| F08 P1 | Week14 capture/observer/projection/store hard-coded w14v510, G####, gamecast_v510_w14 and awayCode/homeCode; QFG inputs omit those canonical team code fields. Prior validation restricts house-workbook source to W14. | Wrong identities, missing prior/context, or rejected public access; not safely portable verbatim. | NCG scope and manifest binding, session-scoped auth grants, no cross-schema access. Tests fail closed on wrong release/game/run/input. Approve topology. |
| F09 P1 | Legacy access requires complete correction audit but knownCommands excludes QFG overtime_timeout and deadman_batch; sticky correction policy covers score, clock_set, edit_commit, end, reopen_live. QFG raw football record does not include originating run ID; restart clears history, continuation retains prefix. | Unknown legitimate command blocks or wrong run attribution; correction must never rewrite prior evidence. | Explicit command taxonomy and run-aware journal; keep sticky correction block, allow temporary Edit cancellation only absent correction; tests pause/delay/reopen/reset. Approve contract, no relaxation by default. |
| F10 P1 | QFG board counts, IDs, schema, URL/signing/session identity and scheduler sweep are QFG-specific; 5.1 store reads are authenticated Chairman-only. | Copy/rename is insufficient; public safety or cross-release leakage risk. | One-game NCG-only writer/grants/kill switch, public projection read endpoint, route overlay not replacing old routes; QA isolation and coexistence test. Approval required prior to provisioning. |
| F11 P2 | Source doesn't emit a distinct complete transition/drive-start timestamp at every kickoff, Q3 or OT series and does not model player rosters or all penalty/replay events. | Exact drive timing and invented stats not supportable. | Capture transition evidence passively; before capture, report only supported drive yards, snaps/outcome; missing data BLOCKED. Design approval. |

## 6. Mathematical WP contract audit and Phase 2 choice

**Current code:** Week14 illustrative-wp.mjs (blob f1a21b7ccd69fc5c21dc73bbcce3443659bc0f42); observer.mjs (8cd4f21f99058bdb22bd4ab0ab3621e478297c60), capture.mjs and pipeline.mjs. Prior validates canonical favorite/other, approved expected margin, source provenance/context hash. House prior allows a W14 workbook and exact row/hash; other accepted kinds are APPROVED_SIMULATION_ENSEMBLE and QA_FIXTURE (QA only). Frozen at launch. Sticky correction blocks WP thereafter; edit open temporarily blocks; no prior or missing kickoff evidence blocks. Compact view labels calibration DEFERRED. Formula (favorite perspective):

- Q = quarter length (600 or 900 s), T=4Q, t=(4−period)Q + clockSeconds, u=t/T.
- D = favorite score − other score, in points; m = nonnegative unrounded favorite pregame expected margin in points.
- Field value F(y)=5−0.04y points, y=yards to goal (0–100), illustrative anchors. V=+F or −F based on possession; 0 at kickoff or null possession.
- R=m u; M=D+V+R; S=sqrt(2² + ((1/0.14)²−2²)u); P(favorite)=sigmoid(M/S). Pregame kickoff P=sigmoid(.14m). Other side=1−P. Nonterminal OT unavailable; untied final P=1 or 0; tied final rejected. Observation is not official acceptance.
- Capture contains down/distance/TOs but observer does not feed them to calculate; no actual observed snap efficiency feature. 5-second slot sampling and terminal/special observations do not provide exact per-play WP. Pending outcome is excluded from capture; maintain this.

**Proposed paths (Chairman decision, not adopted):**

A. Retain illustrative model, adapt identities and commit-driven capture; visibly label uncalibrated and BLOCKED during live OT. Faster but does not satisfy full championship requirement.
 
B. **Recommended** simulation-backed calibrated state-conditioned observer: independently simulate the pinned 5.0.9 engine offline with independent QA streams and locked/representative contexts, fit or empirically estimate conditional win likelihood from public/observed state only, not live seed/pending play/RNG. Prior sourced from approved manifest/ensemble and frozen at Launch. Inputs: favorite identity; TEAM/OFF/DEF strength context, neutral/venue/weather; score differential (points), remaining regulation time (seconds), possession, spot/yards-to-go, down, distance, both TO counts; eligible observed team performance as a shrinkage feature only after validation; for OT, round/series/phase/try, score and remaining series opportunity. Model remains a pure versioned inference function; no gameplay dependency. One observation per committed resolved snap, meaningful period/OT/possession transitions and approved clock-state changes; optionally throttled read-only delivery or display refresh, not a second arbitrary WP event. Exact feature encoding, smoothing, fit, coefficients/outcome distribution, ensemble count and error/calibration tolerances require Phase 2 mathematical specification and approval. No fitted weights or validation asserted today. Validate holdout Brier/log loss and reliability vs incumbent, boundary monotonicity, complementarity, OT coverage, late-game/TO counterfactuals, fixed-seed replay and prohibit hidden RNG leakage; separate QA/prod prior provenance. At clean football terminal, one winner gets 1 and other 0; ties or inconsistent state BLOCKED; correction block remains sticky. Public may label model estimate and data as-of revision; no invented probabilities or causal narratives.

WP **BLOCKED** until approved prior, mathematical spec, exact capture and held-out validation. A provisional illustrative fixture can be used in QA only if explicitly designated. Do not make browser-generated estimates.

## 7. Proposed transport / state contract

This is a design draft (not API deployed). One authorized manifest, 1 game, 2 teams, 6 rating values. Proposal: releaseId = 5.0.9_NCG; separate runtime API ID / gameplay lineage / QA run namespaces; final scheme subject to isolation approval. Public snapshot reads current authoritative score/period/ball and lifecycle, plus latest synchronized projection or explicit projection lag. Chairman command response must include authoritative revision & durable receipt. No read can advance football, WP or scheduler; UI only animates bounded clock interpolation, identifies stale/interpolated state and reconciles at authoritative update; never claims uncommitted play.

| Trigger | Inputs and validation | Responsible writer / transition | Delivery and recovery |
|---|---|---|---|
| Create/lock manifest | Authorized exact identities, frozen data hash, QA/prod policy | NCG-only writer initializes UNLAUNCHED | Return revision 1 and readiness; refuse wrong manifest, duplicate request replays |
| Launch | Active Chairman + NCG role/session grant, expected state version/token, idempotency key, approved manifest/prior | Existing engine launch semantics, toss, lock contexts; no auto-start semantics changed | Commit receipt, notify both surfaces; retry returns original event |
| AUTO/ON AIR/speed/pause/delay/resume | Existing allowed lifecycle/speed/token rules | Server progression owner; preserve exact pending state | Persist mode and checkpoint; no double command; reject stale incompatible token |
| Progress | NCG scheduler-only signed scoped request, bounded elapsed/CAS | Existing gameplay engine advances once; append typed records and passive observations atomically | Cursor pushes/read catch-up; same committed retry never rerolls |
| Play/stats/WP projection | Committed version and event hash; no browser/pending outcome | Read-only observer worker or deterministic materialization of committed records | Idempotent upsert of projection head, append-only observations; stale/gap BLOCKED with cursor resume |
| Chairman Edit / correction | Verified session/identity, explicit confirmation where required, exact edit token | Retain existing freeze/resume/continuation; preserve old records; sticky block for unsupported stats/WP | Show authoritative corrected scoreboard and correction reason; never erase history; clean cancellation may restore |
| FinalPending/Lock/Unlock/Accept | Retained human lifecycle; QA_ONLY cannot accept | Server only: result acceptance requires authorization | UI clearly separates football final from official accepted; no automatic SEUD |
| Reconnect/read | Public read-only or authorized Chairman read, expected release/game/run & cursor | No state change | Read snapshot at revision, read bounded event page through watermark, dedup by immutable ID, fill gaps; if run changes, load new view/retain history server-side |

**Proposed performance:** set measured service targets during Phase 2. Initial engineering targets to approve: p95 new committed state to rendered board ≤2 seconds under healthy transport; p95 command receipt ≤1.5s excluding explicit network retry; UI shows stale if no valid active-game heartbeat for 10s; bounded retry/backoff during outage, no speculative results. Only relative to committed revision; scheduler cadence must be measured and coordinated, not silently altered in prior releases. Use one server progression writer; event updates rather than per-user engine ticks. Realtime channel is read-only and cursor GET is fallback. No choice of new infrastructure prior to topology approval.

## 8. Isolated fixture evidence

Node v24.24.0, exact pinned source modules reconstructed as scratch copies. No network/DB writes, no QFG actual games, dummy QA teams with 85/85/85 ratings, synthetic fixture seeds, PLAYOFF neutral. Script: `node release-assets/v5.0.9-ncg/qa/phase1-probes.mjs` from repository root. These are **14 narrow audit assertions**; a PASS asserting a legacy adapter error is evidence of incompatibility, not certification of the proposed NCG adapter.

| # | Probe | Assertion result | Witness |
|---:|---|---|---|
| 1 | inventory counts | PASS | [17,27,22,2,1] |
| 2 | regulation resolved play mapping | PASS | {"plays":1,"statisticsKeys":27,"scoreboardKeys":17,"playKeys":22} |
| 3 | postseason commercial record | PASS | {"recordKind":"COMMERCIAL_TIMEOUT","adapterError":"UNKNOWN_HISTORY_RECORD"} |
| 4 | overtime resolved event | PASS | {"ruling":"PLAY","period":"OT","adapterError":"OVERTIME_SNAP_UNSUPPORTED"} |
| 5 | one-point OT scoring record | PASS | "UNKNOWN_HISTORY_RECORD" |
| 6 | OT timeout | PASS | {"ruling":"TEAM_TIMEOUT","adapterError":"UNKNOWN_HISTORY_RECORD"} |
| 7 | OT live field | PASS | {"engineFieldPos":75,"adapter":"OVERTIME_FIELD_UNAVAILABLE"} |
| 8 | punt touchback credit ambiguity | PASS | {"raw":48,"opponentOwn":20,"netPuntYards":48,"fieldDisplacement":20} |
| 9 | pending snap counted before committed play | PASS | {"counter":1,"resolved":0} |
| 10 | multi-play advancement batch | PASS | {"resolved":6,"clockSequence":[592,585,562,539,515,491],"batchEndClock":491,"missingResolvedTimeoutCounts":true} |
| 11 | illustrative prior | PASS | {"model":"GC-WP-ILLUSTRATIVE-0.1.0","p":0.7271082163411295,"calibration":"DEFERRED"} |
| 12 | illustrative nonterminal OT and contextual omissions | PASS | {"contextA":0.7260354090463492,"contextB":0.7260354090463492,"ot":"ot_unavailable"} |
| 13 | postseason 10-minute complete game | PASS | {"resolved":139,"commercials":17,"adapterError":"UNKNOWN_HISTORY_RECORD"} |
| 14 | postseason 15-minute complete game | PASS | {"resolved":198,"commercials":17,"adapterError":"UNKNOWN_HISTORY_RECORD"} |

14 expected / 14 executed / 14 PASS. Two complete fixtures only, not distribution or full-board tests.

Historical reference: tests/v510/reporting.test.mjs, tests/v510/punt-touchback.test.mjs, tests/v510/wp.test.mjs, release-assets/v5.1.0/BACKEND-VERIFICATION.md and STATUS.md. Historical regulation-only data-contract restricts reporting to Chairman, explicitly says regulation-only snaps with OT line score, blocks correction, and permits illustrative WP. Prior test results do not transfer to NCG.

## 9. Release gates and next approval

| Gate | NCG release status |
|---|---|
| 1 Engine/state integrity | NOT TESTED |
| 2 Fixed-seed regression | NOT TESTED |
| 3 Multi-seed distribution | NOT TESTED |
| 4 Full-board/load and coexistence | NOT TESTED |
| 5 Poll/chunk invariance | NOT TESTED |
| 6 1x vs 50x invariance | NOT TESTED |
| 7 Backend persistence/versioning | NOT TESTED |
| 8 Chairman console integration | NOT TESTED |
| 9 Public console integration | NOT TESTED |
| 10 Mobile Safari | NOT TESTED |
| 11 Existing-session compatibility | NOT TESTED |
| 12 Chairman approval of candidate | NOT TESTED |

Source provenance PASS; inventory coverage 69/69 PASS; audit probes 14/14 PASS. Actual new NCG implementation, live probability, chosen inputs, layout and release activation remain NOT TESTED/BLOCKED. Do not mistake source audit for release certification.

**Phase 2 approval package required:** (1) standalone UI layouts, (2) NCG typed source/derived contract and OT support, (3) exact WP mathematical model/prior/validation methodology, (4) approval of punt net definition, tries/statistical coverage, and correction semantics, (5) isolated infrastructure topology and measured delivery targets. Recommend leave shared 5.0.9 gameplay unmodified except approved passive additive capture after invariance tests; defer final input lock until actual semifinal result approvals. No production activation. Rollback of this audit is simply revert the audit document and QA-only probe; no cloud restoration needed.
