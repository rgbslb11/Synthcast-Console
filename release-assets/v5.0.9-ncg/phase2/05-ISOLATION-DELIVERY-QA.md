# Approval package 5 — Isolated infrastructure, delivery, resilience and release gates

**Design only.** The verified active QFG/BG project and deployed engines are protected. No existing or new Supabase project, schema, cron, Edge Function, Pages route, credentials, schedule, ratings or game result was changed. Approval required before provisioning; cost/quota and current platform capabilities will be verified then. Existing GameCast organization is a candidate given prior organization preference, not authority to provision.

## 1. Proposed topology and boundaries

Recommended strongest isolation: local offline QA first; a dedicated NCG **QA-only** Supabase project in the existing GameCast organization (separate Postgres, service-role signing/auth, endpoints and namespace); after successful isolated rehearsal and explicit authorization, a distinct dedicated **NCG production** project in the same organization (independent secrets, scheduler, data and release kill switch). A branch or new slug in the active QFG/BG backend is insufficient isolation. If project quota/cost is unacceptable, propose a separately approved alternative with dedicated NCG resource isolation and demonstrated denial of cross-release writes; do not silently reuse existing operational project.

- Git: release/gamecast-v5.0.9-ncg only, source imports pinned five module blobs. Future NCG app paths release-assets/v5.0.9-ncg/ and public/cfp-ncg/{chairman,public}/. QA and prod build manifests distinct, route overlay preserves all prior published artifacts. No existing workflow runs for planning changes. QA preview only at authorized isolated route; no production route until approved. No older route replaced.
- Database: dedicated NCG tables for manifest (locked revision), sessions/current authoritative checkpoint, immutable committed source revisions, journal events, commands/idempotency receipts, outbox, reporting heads and cursor-indexed normalized ledger, WP priors/model artifact reference/immutable observations, operation audit, release control. QA/prod identity explicitly enforced, schema private, RLS and least privilege, authenticated Chairman scoped to session and release, public only safe read projection through read-only endpoint. Service-role keys never browser-supplied. Scheduler signing secret distinct and rotated per environment; no Auth or scheduler credential reuse.
- Single writer: exactly one active NCG session and one authorized progression scheduler per environment. Transaction uses expected version + lock/CAS; release kill-switch checked by command and scheduler RPC. Healthy scheduler advances elapsed only from durable state, reads never generate events. Run/continuation identity and old receipts retained. No scheduler for completed/nonoperating sessions except authorized lifecycle recovery. Existing deadman launch order preserved, no unrequested launch.
- Runtime: immutable stock engine import plus 1-second observation adapter as proposed in package 2; version and digest pin. If boundary stepping fails deterministic tests or latency budgets, BLOCKED; optimize wrapper only with equivalence evidence, not gameplay engine changes.
- Delivery: durable outbox after transaction; observer processes committed records in order, idempotently. Realtime fanout hints only; GET cursor/snapshot fallback, no per-client writes or independent simulation. Separate current authoritative and derived watermarks. Projection or WP unavailable does not corrupt gameplay; clear lag/availability and require full readiness before game launch. Public cannot write, query raw state or see private audit.

## 2. Proposed performance and freshness service targets

These are approval targets, not achieved measurements. Measure in isolated QA, exact hosting configuration, representative devices, 1× and accelerated modes; do not use existing live production games for load.

| Metric | Target / measure |
|---|---|
| Engine cadence | NCG-only proposed 1 s scheduler target at 1× if supported; prove cost/limits and no overlapping writer; otherwise revise with explicit approval before activation |
| Commit-to-render freshness | p95 <=2.0 s for both clients healthy connected |
| Resolved boundary-to-render | p95 <=3.0 s at 1× healthy; compare committed boundary and actual clock/receipt, separate network/platform delay |
| Chairman command receipt | p95 <=1.5 s healthy server+network (exclude explicit retry uncertainty, measure separately) |
| Projection lag | p95 <=1.0 s after committed source for PBP/stats/WP, no skipped records |
| Active stale warning | 10 s without valid active heartbeat/source; show last verified version and age; no stale label for FINAL or UNLAUNCHED simply because football state is static |
| Poll fallback | Read-only snapshot/events every 3 s active when realtime unavailable, jitter, backoff 3→6→12→30 s on errors; no idle high-frequency polling on final; reconnect bounded pages |
| Reconnect | Gap repair from acknowledged cursor, p95 <=5 s for representative <=250 missed records under healthy connection; large gaps page/recover no data loss |
| Client capacity | One NCG session, one Chairman, target 250 simultaneous read-only clients + one scheduler, both desktop and mobile profile; test fanout, rate limiting, API calls/DB/egress measured |
| Reliability | 0 duplicate/replayed-as-new resolved plays, 0 mismatched accepted histories, 0 unauthorized/cross-release writes; report all errors and recovery, no fabricated PASS |

Validate current Supabase capabilities, quota/cost, Realtime transport/replication, scheduler minimum supported cadence, transaction/RLS policies and signed access before choosing exact mechanics. If push unavailable, bounded polling must stay read-only; do not increase engine ticks per viewer. Use workload model and test resource ceilings; approval of cost/resources before cloud provisioning.

## 3. Fault-tolerant sequence and monitoring

1. Validate authenticated command/environment/session, expected version/control token, payload hash, idempotency key. No duplicate browser submit while pending.
2. One writer clones committed engine state, executes approved retained behavior, validates manifest/game identity, event continuity and source digest; atomically commit state version + event records + receipt + outbox; failure before commit rolls back. After commit/response failure, query receipt or retry same key, no reroll.
3. Observer workers claim only committed source revisions by lease/progress; reconcile gaps and recover in order. Append WP observations and normalized play/source hashes; idempotent journal constraints. If source/digest conflict or unknown event, mark affected projection BLOCKED, alert Chairman; do not silently skip.
4. Realtime layer emits version hint after commit. Client reconciles snapshot and bounded cursor; monotonic version/run checks, no out-of-order score regressions, no duplicate plays; selection persists. Wrong release/run invalid, changed run explicitly resets display with historical records accessible separately.
5. Health: state revision, last committed timestamp, scheduler last success/lag, outbox backlog, projection and WP watermarks, receipt failure/latency, read latency, clients, error codes, capacity; no raw secret/RNG visible. Alert on stale reconciliation, duplicate digest conflict, locked result writes, scheduler overlap or auth mismatch. Graceful degradation: last verified snapshot + age, explicit BLOCKED for derived lag; no fabricated scoring or WP. Operator should see uncertain command and receipt status.
6. Rollback: NCG-only kill switch disables write endpoints and scheduler; archive durable events/receipts snapshots and audit, retain accepted history, prevent duplicate launch; restore ONLY independently verified NCG route/release version or re-deploy previous NCG version after approval. Never reset QFG/BG/FCS or accepted official results. QA can be torn down after explicit retention decision; no destructive action assumed. Backup/restore test on isolated QA before production activation.

## 4. Phase 3 vertical slice and Phase 5 release gates

Phase 3 after approval: implement local isolated NCG-only manifest/one game; stock engine import + observation adapter; source/journal atomic store with simulated persistence faults; one Launch → progression → resolved play → typed event → scoreboard/stats/WP fixture projection → both read/UI clients; no production credentials or writes. WP numerical placeholder is explicitly QA_ONLY/BLOCKED until validated model; do not invent production probabilities. Then adapt full game/OT/drive, operator controls and live delivery. Hosted QA only after separate provisioning authorization/verified isolation.

| # | Gate | Required test and evidence |
|---:|---|---|
| 1 | Engine/state integrity | Same pinned five digests; valid period/score/TOP/clock/GL/possession/TO/OT invariants; no football retuning; exactly one game |
| 2 | Fixed-seed regression | Same seed + inputs produce same full normalized football history with observer disabled/enabled; restart and continuation behavior |
| 3 | Multi-seed distribution | Paired seeded population scoring/margins/upsets/plays/TOP/GL/OT; no unexplained changes; WP model separately calibrated with heldout/CI |
| 4 | Full-board/load coexistence | NCG one-game + 250 concurrent QA clients/cadence; modeled prior-release service load only in isolated harness; prove no cross-release writes and no live quota surprise |
| 5 | Poll/chunk invariance | 1-second boundary vs arbitrary chunks/equivalent elapsed, read cadence changes no writes/events; checkpoint exact at every boundary |
| 6 | 1× vs 50× invariance | 1/4/10/20/50 speed same normalized football events for equivalent synthetic time; timing controls separate |
| 7 | Backend persistence/versioning | DB transaction/lock/CAS, source journal and idempotency receipts, event/outbox recovery, process restart and restore; fault injection |
| 8 | Chairman integration | Auth, wrong role/session/revision, all commands/state availability, confirmations, correction/receipt/locked/QA protections, refresh/reconnect |
| 9 | Public integration | Same revision, safe field/score/stats/WP, read-only API, no private fields, cursor order/gaps, final result status |
| 10 | Mobile Safari | Actual iOS Safari both surfaces, touch/scroll/focus, no clipping or overflow, realtime reconnect; desktop 1920×1080 visual QA |
| 11 | Existing-session compatibility | Protected source/routes/schema hashes, explicit wrong-release denial, isolated operational coexistence, no prior release mutation |
| 12 | Chairman approval | Review evidence per gate and model validation; lock actual NCG manifest and approve separate deployment and activation |

All 12 production release gates remain NOT TESTED in Phase 2. Only narrow observation feasibility fixtures and static design checks are verified; no live/auth/database/load/production/browser test claimed. Phase 3 implementation authorization does not constitute Phase 8 production authorization.

### Chairman broadcast timing QA additions (gates 1, 5, 6, 8, 9, 10)

Verify both readouts against the exact committed 5.0.9 timing state, with 10:00 and 15:00 modes and every quarter/slot; check just before/at/after window threshold, first-unused eligible ordering, already-overdue slot, ineligible mid-drive, possession change, team timeout with deferred commercial, replay/review/injury when supplied by the engine path, two-minute (crossing during play and dead-ball runoff), missed/unconsumed slot, no more slots, quarter-end/halftime, OT setup, no break and final. Verify positive breakSeconds starts return countdown; compare each committed decrement at 1/4/10/20/50×, actual label, commercial end, pause/Delay/Edit freeze despite GL advance, exact resume and next-period transition only from engine. Assert repeated reads do not advance game, stale/reconnect reads never extrapolate, malformed source => BLOCKED, no public data exposure, no new event or command, no timing or engine changes, and both readouts visible without clipping at desktop/mobile sizes. QA NOT TESTED until actual implementation; static fixture is not operational.

## 5. Approval requested

Approve dedicated QA and production topology **in principle**, pending quota/cost/current-doc verification and explicit provisioning authorization. Approve targets and fault/recovery/rollback plan; accept that all operational gates precede activation. If resources cannot support isolated projects, pause and present alternatives. No deployment or activation is authorized by this design package.
