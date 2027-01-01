# Approval package 2 — Authoritative data, event and control contract

**Proposed release/contract IDs:** releaseId `5.0.9_NCG`, operational identity `GC-5.0.9.NCG`, gameplay lineage `GC-CCG-V5.0.9-RC1`, source `GC-NCG-SOURCE-1`, derived `GC-NCG-1`, delivery `GC-NCG-DELIVERY-1`. These are proposed NCG-specific values, not changes to the existing imported runtime. Preserve shared engine and all five matched module blobs exactly. Do not mutate QFG/BG/FCS or deploy against their schemas.

## 1. Identity, manifest and validation

One immutable manifest revision contains exactly 1 approved game, 2 distinct canonical team IDs and 6 finite TEAM/OFF/DEF values (range as approved for source package; no silent recalculation), official game ID, away/home canonical identities/names/entering records/logos, phase, bracket slot, kickoff UTC and displayed ET, venue/location, network, neutral/HFA flag, approved weather/context, allowed quarter length (600 or 900 sec) and PLAYOFF timing profile. Manifest hash = SHA-256 canonical JSON (sorted keys UTF-8, array order preserved); approve authoritative source/version separately. Reject missing ratings/IDs, wrong count, unsupported period/profile, placeholder data in a production manifest. Missing not silently inferred. The exact finalist identity/ratings/carriage/venue remain BLOCKED until official approval.

Session identities carry deployment environment QA/PROD, release ID, UUID session, distinct public slug (recommend ncg509qa-… and ncg509-…; random unguessable token for public URL routing, not an auth secret), game ID, input revision/hash, engine lineage and imported source fingerprints, run ID, originating run ID, continuation parent (nullable), monotonic stateRevision (integer >=1), eventSequence (global within session starting at 1), sourceOrdinal (0-based per revision), current lifecycle. Never reuse run/sequence on restart; same-seed restart produces new run identity with same seed/history outcome, new-seed purge new run and seed; live edit continuation retains original records and parent lineage. Public can receive opaque run identity but never seed/random/pending state. Source clocks only: scoreboard seconds, GL seconds, committedAt and source Master Zulu ISO-8601 UTC. Commit timestamp is not fictional wall time at snap.

Exact 69-item legacy contract preserved separately in [contract-inventory.json](contract-inventory.json), with explicit source/availability disposition from Phase 1, types and units. NCG adds identities, logo manifest references, typed event and scoring/OT/clock evidence; it does not change existing GC-STATS-1. Distinguish NO_DATA/NOT_STARTED, AVAILABLE, UPDATING (lag with explicit watermark), BLOCKED (missing/inconsistent/unsupported/corrected). Null value is not zero. Field-level availability contains status/reason/sourceRevision/sourceEventSequence. Invalid unknown event blocks dependent report, not authoritative score. Do not let independent clocks, event cursors or derived version masquerade as each other.

## 2. Preservation-first observation adapter

**Engine preservation is mandatory**: use unmodified imported 5.0.9 engine module (blob 1b3eb81…), timing module (86053af…), and its three transitive imports. No changes to gameplay rules, RNG, weather, ratings, timing or shared engine API. An NCG-only driver may split each authorized elapsed advancement into 1 synthetic-second calls to the original exported advanceGame(g,1) on a private draft; never call generatePlay or applyPlay from the observer; never examine hidden pending outcomes or RNG in projection/WP. This is a proposed wrapper, not new football code.

For an authorized scheduler/command tick:
1. Verify NCG release/game/session, current version, permitted command and idempotency. Obtain private committed checkpoint once. Derive elapsed wall delta and effective speed exactly as retained project semantics (including frozen GL at real elapsed and no progress on UNLAUNCHED/FINALISH). Preserve deadman scheduling order and existing elapsed guard. No new client-generated progression.
2. Clone state (one game); for each synthetic second, collect **allowlisted observable pre-boundary snapshot** (scores, period, clock/GL, possession, down/distance/field, TO, OT phase/series/round/tryKind, lifecycle/activity/status, existing history length). Call original advanceGame once for one second. Observe appended history in source order and allowlisted post-boundary snapshot. Do not read pendingPlay outcome or live RNG; driver persists untouched raw state server-only for recovery.
3. Emit typed records for appended scoring, play or timing entries and transition evidence when observable state changes. A play's pre-snap down/distance/spot/acting team and resolution clock come from source; pre-boundary TOs and post-boundary TOs/clock/period/possession from snapshots. Do not pretend pre-boundary time equals exact snap time unless captured/proven. Event-specific scoreAfter comes from record; post-boundary state may be next setup (e.g. OT advance), label explicitly. For zero-clock transition without play emit PERIOD_TRANSITION/series/try transition with from/to. No scoring duplication, no assumption that g.lastPlay is a resolved snap.
4. Guard if >1 resolved play per second or unknown/invalid source condition: do not produce inaccurate event observations; fail closed, retain prior authoritative revision and log BLOCKED, require QA review. Do not alter accepted history or try to replay against production. If needed reconsider driver design before implementation; no shared-engine modification allowed.
5. Apply existing command or deadman operation at same protected boundary as current runtime. Capture command/control and correction/run evidence with complete source identity. Transactionally commit authoritative state, immutable event records, outbox, version and request receipt together. Derived projections/WP process only committed outbox. Failure before commit leaves previous checkpoint; retry same id returns old receipt after commit, not reroll. Late/duplicate observer deliveries dedupe by journal key.

Feasibility witness in Phase 2: 24 ordinary neutral PLAYOFF runs (2 quarter modes × 3 strength configurations × 4 seeds) + 2 forced OT start fixtures. Bulk advance versus 1-second advance matched 26/26 normalized complete football states (including RNG state and histories after excluding only wall timestamps), identical 26/26 resolved-play counts; max one resolved play per step; four fixtures entered OT. This is narrow local proof-of-feasibility, not scheduler/command/invariance certification. See `qa/phase2-observation-feasibility.mjs` and `qa/phase2-feasibility-results.json`. Phase 3/5 must independently test randomized chunks (1, 4, 10, 20, 50 speeds), pending boundaries, pause/edit/OT, retries, histories, DB and latency. If equivalence or performance fails, stop before proceeding. No shared engine instrumentation or modified gameplay fallback authorized.

## 3. Immutable journal

| Record kind | Required source | Use |
|---|---|---|
| SIM_SCORE | period, source=SIM, team, points, GL timestamp; link related resolved play when applicable | Official engine scoring reconciliation; separate from resolved count |
| RESOLVED_PLAY | history preSnap & adjudicated, acting team, scoreAfter, ruling, category/raw yards, resolution period/clock/GL, source ordinal, boundary observations, scoringTeam if points | One play ledger entry; regulation and full OT |
| TIMING | source ruling COMMERCIAL_TIMEOUT or TEAM_TIMEOUT, period/clock/GL, slot/reason/duration or team; separate inferred state transition only when observed | Break ledger, never count as snap or score |
| PERIOD_TRANSITION | observable from/to canonical period, OT round/series/phase, clock and possession transition | Drive boundary and WP opportunity update; do not create period 0 |
| CONTROL | validated committed command, authorized actor, receiptId, previous/new lifecycle/mode; public only allowlisted lifecycle status | Private audit, no fabricated play |
| CORRECTION | command, previous/new observable state, verified actor, correction reason, parent/continuation identity | Sticky correction gate, prefix immutable, no reclassification of prior records |
| RUN_TRANSITION | old/new run, reason and source checkpoint reference, within same session monotonic cursor | Restart/continuation attribution; prior prefix stays original run |
| CHECKPOINT | source revision, committedAt, available scoreboard/GL state and event high watermark | Commit version and reconnect, no extra snap |

Each source record includes schemaVersion, releaseId, sessionId, gameId, originRunId, stateRevision, sourceOrdinal, eventSequence, kind, committedAt, event payload/hash. Source digests are immutable; if same id different digest = P0 conflict/BLOCKED. If raw engine history resets, new run's rawHistoryIndex resets but global eventSequence never does. If continuation retains prefix, only appended events assigned new run. Validate actual score additions once (score prefix/tally links; manual scores become control/correction, never team derived scoring). Enforce per-team counts/period valid, no silent omission. Period labels 1,2,3,4,OT,2OT,… only. OT raw event may refer next setup: retain play period, series, try kind and both boundary snapshots; distinguish pre-snap, play endpoint and next-state field. Unknown/different category/ruling is BLOCKED unless explicitly approved.

## 4. Derived read contract and pagination

One versioned snapshot envelope: releaseId, sessionId (opaque), gameId, runId, inputRevision/hash, engineLineage, contractVersion, stateRevision, eventHighWatermark, sourceCommittedAt, lifecycle, scoreboard, availability, projectionWatermarks per scoreboard/plays/stats/drives/WP, provenance versions. Public payload allowlist excludes seedHex, rngState, pendingPlay, coinToss seed, runHistory private details, signing/auth/service credentials, raw history, correction payloads and private weather/power inputs; approved public matchup/rating display only per manifest. Chairman payload adds authorized operation controls/tokens/receipts and read-only private audit endpoints; no raw hidden next outcomes. No client projection from arbitrary user-supplied authority.

- Proposed endpoints: GET /health, /public/snapshot, /public/events?after=&through=&run=, /public/drives, /public/stats, /public/wp (and authenticated equivalents). Names are internal contract proposals, not live URLs. Public GET/OPTIONS only. Authenticated Chairman POST /command with expectedRevision, session/game ID, command, payload, idempotencyKey, edit/precondition token where required; create/manifest lock and recovery separately authorized; scheduler signed advance with same scope/CAS, not public.
- Read snapshot R with event watermark H. Bounded page default 50, max 250, ordered eventSequence, requires correct release/session/game/current run and through=H. Cursor nextSequence = last returned contiguous source cursor; filtered records still advance explicit next cursor with coverage; no client assumes contiguous *play* numbers from raw event IDs. Return empty end page if exhausted; reject invalid cursor/watermark or mixed run/revision. New revision -> reconcile via high-watermark update, never silently replace selected history; old run history accessed separately with explicit lineage. Gaps re-request from acknowledged cursor. Stale/lag -> show last verified state with labelled age and matching source or fresh authoritative score plus derived section UPDATING, never merge mismatched revision into a false current snapshot.
- Websocket/realtime notification is hint {release,session,game,run,revision,highWatermark,committedAt}. It cannot advance engine or contain private state; client fetches durable snapshot/events and validates IDs. Falling back to GET/read does not invoke write/observer. Both surfaces reconcile same version; chart uses committed WP records with observation cursor separately from eventSequence.

### Chairman-only broadcast timing projection (two additive readouts)

Add a read-only `broadcastTiming` object to the authenticated Chairman snapshot, scoped to the same session/run/revision/committed timestamp; **exactly two readouts** beyond the 69-item legacy inventory. No command, new engine clock, new event kind, polling mutation or persistence write is introduced. Existing immutable COMMERCIAL_TIMEOUT and TEAM_TIMEOUT events remain evidence; use committed checkpoint timing state, never browser-derived wall time.

| Readout | Proposed fields | Authority / behavior |
|---|---|---|
| Next TV timeout | status, secondsUntilWindow (nullable nonnegative integer, football-clock seconds), slot (nullable), opensAtScoreboardSeconds (nullable), triggerKind (COMMERCIAL_WINDOW/TWO_MINUTE_TIMEOUT), held | Read-only projection of committed quarter, quarterLengthSeconds, scoreboardSeconds, tvBreaksTaken, timingProfile, lifecycle and OT presence. Window is eligibility, never exact future stoppage time. |
| TV return / break countdown | status, remainingSeconds (nullable nonnegative integer, synthetic seconds), label (nullable), held | Directly from committed breakSeconds and breakLabel. Positive value is an actual engine break; no active break = null, not a guessed team timeout. Labels identify TV timeout, two-minute timeout, halftime, end-quarter, OT setup as actually committed. |

Derive commercial window from the pinned read-only exported `nextPostseasonBreak` helper using a minimal timing-only query object (not the raw game, no hidden pending-play/RNG fields). Evaluate a hypothetical positive scoreboard clock within the current quarter, with breakSeconds=0 **on the query object only**, postseason timing and actual taken-slot set, reason CHANGE_OF_POSSESSION. Search from the committed clock downward for the first eligible unused slot; find its opening threshold with the same pure helper, including overdue openings. This is a mathematical query of existing rules, not calling advanceGame, generating a play, or modifying state. The helper already enforces first-unused-slot ordering. In Q2/Q4 use `hasTwoMinuteTimeout` and the existing two-minute threshold (120 seconds): compare future eligible boundaries and use the earlier upcoming opportunity; identify two-minute eligibility separately when due, and preserve the engine's two-minute priority when the boundary is reached. A due ordinary slot is still waiting for an eligible stoppage; the UI cannot guarantee it will precede the two-minute timeout. If a two-minute threshold was crossed but not taken, show due/awaiting authoritative timing rather than claiming it will start. No remaining slots in current quarter = NOT_APPLICABLE; never forecast a new period or OT. Source-side pending team-timeout commercial deferral is not an active break until breakSeconds becomes positive; no access to hidden next-play outcomes to predict it.

Status: next-window COUNTDOWN / ELIGIBLE_WAITING / TWO_MINUTE_DUE / NOT_APPLICABLE / BLOCKED; break ACTIVE / NO_ACTIVE_BREAK / NOT_APPLICABLE / BLOCKED. `held` is true on pause, delay, edit or when football clock is stopped (next-window clock only); break countdown held only when engine progression is frozen. During active break the next window is held; if current quarter ended, next window NOT_APPLICABLE until new period is committed. Source version, freshness and availability inherited from snapshot; stale values labelled and not extrapolated. Reject missing/invalid timing fields, unknown slots/profile or unsupported state as BLOCKED, never substitute values. No timing fields in public allowlist. No changes to legacy 69 rows or existing source event taxonomy. Schema/design acceptance required before Phase 3 implementation.

## 5. Command lifecycle and permission contract

For every command: explicit trigger, expected version, scoped verified identity, payload allowlist, server lifecycle/precondition check; responsible writer is NCG authoritative command service using retained engine/ops semantics; transaction writes checkpoint/events/receipt, commits then publishes notification, both UIs show same state. Duplicate idempotency key with same canonical request = original receipt, different request = conflict. Stale strict state/token = reject 409, UI fetches verified snapshot and permits explicit resubmit (not blind retry). Unavailable backend = no confirmation of success; query receipt/recover. Missing auth 401, forbidden 403, invalid payload 400; locked QA/accepted states fail closed. Confirmation required as retained; no new football action.

| Trigger/command | Inputs & validation / transition |
|---|---|
| create / manifest lock | Authorized Chairman + designated NCG release, exact approved one-game manifest and input hash; create UNLAUNCHED state; QA distinct policy |
| quarter_length | UNLAUNCHED only, seconds=600/900, retained mode |
| weather_set | UNLAUNCHED, approved source weather config; locks on Launch |
| launch | UNLAUNCHED + power/data/prior readiness + role; engine launch & toss, locks input/prior, ACTIVE; existing auto behavior unchanged |
| auto | ACTIVE, power ready; toggle AUTO, ON AIR mutually exclusive |
| on_air | ACTIVE; toggle, AUTO mutually exclusive |
| speed | ACTIVE AUTO only; 1/4/10/20/50 |
| pause | ACTIVE; toggle operator pause; football freezes, GL continues |
| delay | ACTIVE → DELAY, exact pending state, AUTO stops, GL continues |
| resume_delay | DELAY → restored ACTIVE modes/checkpoint |
| deadman_arm | Retained valid config, power ready, exact single game |
| deadman_disarm | Only retained armed/blocked status |
| deadman_batch | NCG one-game only if parity needed; validate sole canonical id, no slate expansion; static review omits multi-select |
| score | Retained valid team/points and ACTIVE/DELAY, strict correction token; sticky correction |
| clock_set | Retained valid seconds/period/ACTIVE/DELAY, strict token; sticky correction; no untimed OT clock edit |
| edit_begin | Retained permitted lifecycle/confirmation, football frozen; GL continues |
| edit_cancel | EDIT with exact token, restore snapshot preserving GL; no prior correction => clear temporary block |
| edit_commit | EDIT plus strict token, validated score/period/spot/down/distance/TO; authoritative continuation where applicable; sticky detail/WP block |
| overtime_timeout | ACTIVE OT only, correct round/team, available TO, retained dead-ball guards; event TIMING, not correction |
| end | ACTIVE/DELAY + confirmation; FINAL_PENDING; sticky manual-ending evidence |
| lock | FINAL_PENDING → LOCKED |
| unlock | LOCKED + confirmation → FINAL_PENDING |
| accept | LOCKED + confirmed human acceptance + PROD; READY; QA_FORBIDDEN |
| reopen_live | Retained finalish + explicit confirmation/authorization; continuation; sticky correction; never silently change previously officially accepted result |
| restart_same_seed | Authorized confirmed reset, new run same seed; preserve prefix; sticky historical correction cannot be erased |
| purge_new_seed | Authorized confirmed reset, new run/new seed; preserve journal; not destructive DB delete |
| power | Rejected APPROVED_INPUTS_FROZEN; no live rating mutation |
| advance / deadman autonomous launch | Dedicated signed NCG scheduler only, expected version and cadence; no read triggers progression; preserve deadman order |
| receipt/status/recovery | Authorized read of current receipt/version/cursor; no reroll/re-execution |
| publish/SEUD | OUT OF SCOPE; no automatic or QA publication |

No independent on-air or manual play generator. Existing engine continues to own gameplay, commands preserve three-clock semantics. Audit authorizes only design; implementation/operation requires explicit approval.

## 6. Phase 3 acceptance

Atomic transaction and rollback under fault injection (after mutation before commit; after commit before HTTP receipt; after outbox commit before projection; duplicate event, stale version, concurrent command). Replay same seed, same inputs and exact normalized football history at all speeds/chunks; compare gameplay source fingerprints before/after. One resolved play → one resolved record, score/timing not counted, exact event order; clean OT and all field/drive cases, correction sticky, no mixed-run cursor, public cannot mutate or inspect private payload, operator token never authorizes wrong NCG session. All live operational gates remain NOT TESTED.
