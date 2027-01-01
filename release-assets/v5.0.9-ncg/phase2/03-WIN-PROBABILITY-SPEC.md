# Approval package 3 — Simulation-backed live win probability

**Proposal: GC-NCG-WP-1, model ID NCG-WP-SIMLOGIT-1.0.0 (provisional).** The 5.0.9 gameplay engine is retained byte-for-byte. This is a new *observer*, not a football decision model, not a source of scores, not an online learning system and not a claim of calibrated probabilities today. Fitted coefficients, final matchup, weather/quarter inputs, prior and all calibration evidence are BLOCKED until independent QA training and approval. The Phase 1 illustrative equation is retained only as a regulation benchmark. Do not substitute it silently if this model is unavailable.

## 1. Meaning and hypotheses

Estimate P(home wins | committed observed football situation, approved matchup/context, pinned engine). Display away probability = 1 − home probability; favorite is a fixed pregame designation, never redefined as leadership changes. A Bernoulli terminal outcome Y=1 for a home win, Y=0 for an away win is the simulation target. Production posterior is a deterministic calibrated estimate, not the probability of the hidden next play. Uncertainty is a population tendency from independent synthetic replicas, not a guarantee or an attempt to force a winner. The separate observer neither consumes actual gameplay RNG nor routes values into engine decisions.

## 2. Context, prior and input freeze

A signed/approved NCG manifest identifies exact two teams, six TEAM/OFF/DEF values, neutral/HFA, venue/weather adjustments, selected 600/900 sec quarters, PLAYOFF timing and all five gameplay source digests. Before launch, use independent full-game replicas of **that exact approved context**, original 5.0.9 engine and retained timing/strategy/OT, with QA-only seeds drawn deterministically from a separate named, versioned SHA-256 seed stream (e.g., hash of context hash, stream ID, index; use first 128 bits). The stream is separate from live game seed and from training/validation streams; no reuse or live outcome exposure. Do not select seeds to achieve a desired winner. If a context changes prelaunch, invalidate the prior/model until rebind/revalidation.

Proposed minimum prior sample N=12,000 independent complete QA games. Let W=number of home wins. Jeffreys-smoothed prior P0=(W+0.5)/(N+1), approximate simulation sampling half-width <=0.9 percentage points at N=12,000 near 50% (Wilson 95% interval on raw W/N; disclose N, W, interval, model context, date/hash, simulator version as provenance, not confidence in real-world outcomes). Any nonreconciled, tied terminal or invalid result is an audit error, not silently discarded; document all failures. Keep observed sample expected margin (home score minus away score in points, unrounded) as benchmark metadata, not a replacement for P0. Favorite = home if P0>=0.5, else away. Freeze prior, calibrated model artifact and context hash at Launch; no pregame value is fabricated before validation. A Chairman-approved alternate external prior would be a separate model decision and must be provenance-bound and calibrated; not authorized here.

## 3. Observed state, exact variables and units

All features are server-computed from committed allowlisted snapshots and immutable eligible resolved events, never hidden RNG, seed, pending play, original future result, future weather or operator expectations. Assess values at the **same committed event boundary** consumed by both consoles.

| Symbol | Definition and unit |
|---|---|
| P0; m | home pregame probability fraction; m=logit(P0)=ln(P0/(1-P0)) |
| Q; T; t; u | selected quarter seconds 600/900; T=4Q; regulation seconds left t=(4−q)Q+clockSeconds; u=t/T in [0,1] |
| D; d | home score − away score (points), d=clip(D/7,−8,8) |
| a | current possession sign: home +1, away −1, no valid possession 0 only for explicit non-play setup |
| f | field position in yards from offense's own goal /100, in [0,1]; y=100−fieldPos yards to goal |
| n; l | down integer 1–4, distance 1–100 yards; l=ln(1+distance)/ln(101); goal-to-go indicator based on distance>=y |
| hTO; aTO | authoritative remaining team timeouts 0–3 regulation, 0–1 in OT; R_TO=(hTO−aTO)/3 regulation or /1 OT |
| v | quarter or period label, OT round bucket O=1,2,3+; series=1/2 (convert engine 0/1), phase INTERMISSION/SERIES/TRY/COMPLETE, tryKind KICK/TWO_POINT/null; first-offense identity and opponent's remaining series opportunity |
| N_i, Y_i, G_i | eligible observed scrimmage snaps, credited offense yards (signed), interception+lost-fumble giveaways for team i; exclude tries and kicks, through current event only |
| mu, rho | training-only aggregate yards/snap and giveaway rate; frozen artifact (not actual live unobserved performance) |
| e_y, e_g | smoothed efficiency difference between home/away; e_y=((Y_h+20mu)/(N_h+20)−(Y_a+20mu)/(N_a+20))/7; e_g=(G_a+20rho)/(N_a+20)−(G_h+20rho)/(N_h+20). Prior shrinkage weight 20 eligible snaps, no per-play updates outside committed source. |
| r | source strength vector [(TEAM_h−TEAM_a)/20,(OFF_h−OFF_a)/20,(DEF_h−DEF_a)/20]; note these are feature normalizers, not engine rating mutations |

State missing/invalid: reject estimates with explicit reason; no guessed possession/field/TO. For actual pregame launch, use explicit P0; at intermission use authoritative pending next opportunity if present, otherwise BLOCKED until verified (do not invent spot/series). Train and serve same event types and ordering. Source observables preserve clock semantics (untimed OT, no GL as game countdown). Efficiency features are proposal; use held-out ablation to approve before retaining them; do not assume "momentum" affects independent gameplay.

## 4. Exact proposed deterministic estimator

Use stage-separated ridge-logistic models with positive temperature scaling; sigmoid(z)=1/(1+exp(−z)). No random sampling at live inference. Home/away symmetry via signed variables, no free intercept, mirrored training samples (flip team orientation/scores/possession/TO/strength/prior; same state opportunities, flip outcome). All feature transformations and fitted coefficients versioned/hash-locked. Numerical logit inputs clipped to [1e−8,1−1e−8]; nonterminal probability normalized as clip(sigmoid(z/tau),1e−5,1−1e−5); display to 0.1% (never round both sides independently to conflicting values: display one then complement). Terminal clean exact outcomes are not clipped.

### Regulation

Let B_k(u) be linear hat basis over knots [0,.05,.15,.35,.65,1], piecewise linear interpolated between adjacent knots; sum B=1, B>=0. Let L=1 if fourth quarter and t<=120 sec else 0. Let H be 1 if goal-to-go and 0 otherwise. Define signed vector (in this exact order):

```
x_reg = [
  d*B_1(u), d*B_2(u), d*B_3(u), d*B_4(u), d*B_5(u), d*B_6(u),
  m*u,
  r_TEAM*u, r_OFF*u, r_DEF*u,
  a, a*f, a*I(n=2), a*I(n=3), a*I(n=4), a*l, a*H,
  R_TO, R_TO*L, a*L, a*f*L, a*l*L,
  e_y*u, e_g*u
]
z_reg = beta_reg · x_reg
p_home = sigmoid(z_reg / tau_reg)
```

No possession variables at kickoff (prior-only) or if explicitly null and safe to represent; reject incomplete live state. Require first six coefficients >=0 so holding other features constant, a higher home score cannot reduce home WP. No forced monotonicity across *different* states (score, possession, TO, spot may change together). Feature strength and efficiency coefficients learned from pinned synthetic engine population; no hand-picked odds.

### Overtime (untimed)

For OT round bucket O∈{1,2,3+}, one-hot E1/E2/E3, series index S=1 or 2. Define b=-a if S=1 (other team receives the second series), else 0; derived from verified firstOffense and current opportunity, not guess. For TRY phase, use actual quality/series, not force a scrimmage down interpretation. Define U_K, U_2, U_INT as phase/try flags for extra-point kick, two-point try and intermission; S2=I(S=2). For try, n/l remain source values as context; no standard stats credited for try. Define:

```
x_ot = [
  d*E1, d*E2, d*E3,
  m, r_TEAM, r_OFF, r_DEF,
  a, a*f, a*I(n=2), a*I(n=3), a*I(n=4), a*l, a*H,
  a*S2, b, a*U_K, a*U_2, a*U_INT,
  a*E1, a*E2, a*E3, R_TO, e_y, e_g
]
z_ot = beta_ot · x_ot
p_home = sigmoid(z_ot / tau_ot)
```

First three coefficients nonnegative. No regulation-clock extrapolation in OT. Use source OT1/2/3+ phase semantics, series opportunity, defensive return/safety and try adjudication. Unknown series/phase, inconsistent observed opportunity or unsupported context = BLOCKED. OT3+ share retained alternate-try structural bucket; evaluate round-specific fixtures including 4OT+ as available. At clean football-terminal untied state (regulation or OT), output winner exactly 1 and loser 0 and label football terminal, not accepted/official. Tie final invalid for this championship. A saved correction blocks WP even if final.

### Fitting

Fit each stage by minimizing weighted binary cross-entropy + lambda times sum(beta_j²)/2, no intercept, constraints above. Use numerically stable log loss (logaddexp); feature vector deterministic, no use of terminal label in predictors. Choose lambda from [0.0001,0.001,0.01,0.1,1] via 5-fold grouped *training-only* validation by complete game/run, tie-break toward larger penalty. Normalize weights to sum 1 per stage, within each independent game weight total 1 split evenly over eligible nonterminal observations; mirrored pairs split original weight in half. Fit beta by deterministic constrained optimizer with pinned version, fixed initial beta=0, objective tolerance 1e−8, max 10,000 iterations, verify convergence. Fit positive tau in [0.25,4] by minimizing weighted log loss on independent calibration games only; tie-break toward tau closest to 1. A nonconverged/invalid fit is BLOCKED. Freeze feature ordering, coefficients, tau, lambda, mu/rho, data hash, prior and model ID. Live source context hash must match exactly; mismatch blocks. Observe with and without e_y/e_g, choose variant via grouped training/validation only; retain them only if validation proves improvement and Chairman approves; record model variant and no hidden data.

## 5. Observation cadence and immutable history

Freeze P0/model at Launch; PRE_GAME record plus explicit KICKOFF record; exactly one record per committed resolved play (including punt, FG, OT tries), observable possession/period/series/timeout transitions if no duplicate play observation, and approved material clock-state transitions. Do not mint a probability observation just because a poll occurred. For clock-only progression, record at a committed football clock crossing an approved 5-second remaining-clock bucket (no interval records when unchanged/frozen; if skipped across large wall chunk, one record at actual observable boundary). Along the event ledger assign deterministic observation ID = SHA-256 of releaseId, gameId, sessionId, originating runId, modelId, sourceRevision, eventSequence or explicit checkpoint/clock bucket key, observation kind; same ID and payload accepted idempotently, same ID with changed digest blocks. Store pHome, pAway (or derive complement), delta percentage points from immediately preceding compatible observation, observed period/clock/GL, score/possession/field/TO/source version, status/reason, feature group trace privately, calibration version and committed timestamp. No intermediate future events fabricated in batch; historical points immutable; new run/continuation does not relabel old record.

Chairman/public share the same public-safe compact observer output; analysis may describe observed input change (e.g., score differential or field/possession swing) and model contribution group, not imply causality or guarantee. During Edit, BLOCKED; clean edit cancel can restore only with complete uncorrected evidence. Saved score/clock/field/possession/TO/quarter correction, manual end or reopen causes sticky per-session/game block across restart/acceptance. Source lag/gap/missing prior/wrong model = explicit BLOCKED/UPDATING. No browser extrapolation. A model shortage never drives engine outcomes; uncalibrated NCG deployment is not accepted.

## 6. Sampling, calibration and acceptance thresholds (proposed)

Development uses synthetic QA teams/representative strength contexts and both quarter modes; no matchup-specific future result guessed. For final production artifact run on the exact locked context. Minimum independently seeded 20,000 additional full games for model development, split by whole game/run using a deterministic separate stream: 60% training (12k), 20% calibration (4k), 20% final holdout (4k). Prior 12k is disjoint. Group runs, not individual plays, to avoid leakage. Keep all successful valid runs; failed runs cause audit investigation, not silent omission. Train separate regulation and OT stage aggregates using their eligible snapshots and independent outcome labels. If OT sample is inadequate, collect additional disjoint complete QA games conditional on entering OT using prespecified seed ranges (no outcome selection). Never condition on winning side. Partition by seed before selecting stage; stage-conditioned oversampling is reported and must not affect regulation prevalence or prior. No fabricated state labels. Minimum OT stage holdout 300 independent OT runs, calibration 200, train 500, and at least 100 independent holdout runs in each OT1, OT2, OT3+ bucket (may require additional sampling). If time/resource/cell support fails, BLOCKED rather than deploy untested OT. If bin coverage is sparse, explicitly flag and increase sample; never lower target silently. Probe extreme late margin, low/no TO, near goal, 4th down, two-point try, turnover/return/safety, first/second series and 10/15-minute contexts independently.

Evaluate full held-out event-weighted and per-run weighted metrics; primary weighted by independent game. Use Brier mean (p−Y)^2, binary log loss, calibration/reliability with ten equal-weight bins, expected calibration error ECE, AUC as descriptive only; 95% paired bootstrap CI by whole game (2,000 independently seeded resamples, frozen method). Report effective run count for each slice. Regulation benchmark = retained GC-WP-ILLUSTRATIVE-0.1.0 with its approved unrounded pregame-margin transform, reconstructed from same pregame independent ensemble and same state context (convert to home perspective). OT benchmark = 0.5 nonterminal null-information estimate, clearly labelled. Proposed minimum:
- Regulation and Q4<=120s slices: mean Brier no worse than benchmark, paired 95% CI upper for new-minus-old <=0.005, log-loss delta upper <=0.01, ECE <=0.03 full regulation and <=0.05 late-game slice.
- OT aggregate: mean Brier <=0.25, paired upper delta <=0.005 versus 0.5, log loss <=ln(2) with upper delta <=0.01, ECE <=0.05. Validate OT1, OT2, OT3+ separately: ECE <=0.07 and no systematic opportunity/side reversal; insufficient cases = BLOCKED.
- P0 finite and complement to 1; before/after state validity, monotonic score at fixed context, exact terminal 0/1, never output outside bounds, no false 0/1 live, no future/pending/RNG trace. Same committed source/model hash => identical probability under repeated read/replay and speed/poll differences; no overwrites.
- Observer-on vs observer-off identical normalized 5.0.9 gameplay histories, final scores, play count, RNG state, OT, timing, pause/resume and lifecycle; raw wall timestamps may differ. Fixed seeds plus multi-seed distribution paired checks (no unexplained changes). Fit and test evidence presented BEFORE production approval, including failed slices, run counts and limitations.

Compute budget and feasible sample counts must be measured in isolated QA before scheduling full training; no cloud quota assumption or active production load.

## 7. Approval requested

Approve this *candidate methodology*: independent 5.0.9 ensembles, exact-context prior freeze, bounded deterministic regulation/OT logistic observer, per-event history, held-out calibration and strict BLOCKED safeguards. Approve thresholds as design targets, not certify them as achieved. Confirm whether to retain observed-efficiency features only after ablation. No change to gameplay, scoring/rating/timing/probabilities of the simulation itself. If Chairman instead chooses speed over calibrated OT coverage, that is a new explicit decision with limitations; not assumed. Production WP remains BLOCKED until artifact/validation and final input lock are accepted separately.
