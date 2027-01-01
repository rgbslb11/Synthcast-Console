# Approval package 4 — Statistical accounting, drives, overtime and corrections

**Proposal.** No change to any 5.0.9 football outcome, scoring, clock, punt, return, try or correction logic. Legacy GC-STATS-1 mapped 69/69 in Phase 1; NCG contract extends regulation-only reporting to admitted full overtime and a public allowlist. Do not invent individual-player data, penalties/reviews or complete kickoff/return sequences the engine does not generate.

## 1. Typed event taxonomy

- RESOLVED_PLAY: exactly one committed football event from history with preSnap + adjudicated. Scoring entries, commercial/team timeout events, control events, period transitions and unapplied pending plays are separate. Preserve original description and raw generated yards; classify recognized source descriptions/rulings. Unknown shapes cause explicit dependent-report BLOCKED.
- Eligible **standard scrimmage** categories: RUN, FUMBLE_LOST, SACK, KNEEL, COMPLETE, INCOMPLETE, INTERCEPTION; include regulation and OT SERIES. Exclude FIELD_GOAL, PUNT, EXTRA_POINT and TWO_POINT_TRY from ordinary scrimmage snaps and offensive yardage. OT tries have distinct play entries and conversion/attempt scoring summaries, not ordinary rushing/passing/conversion totals. Defense-return evidence separate from offensive credited yards. Explicit flags per play: isScrimmage, isTry, isKick, turnoverGiveaway, firstDownConverted, offensiveTD, scoringTeam nullable, ruling, source availability.
- SOURCE SCORE: only engine SIM scoring ledger contributes to team period tally; play points link to scoring entries; never add same points twice. Manual score/edited score are authoritative scoreboard changes but not fabricated SIM scoring events. Validate running score on every play and terminal line score, per team and canonical period; discrepancy blocks dependent details.
- OT phases: OT1 series can include 6-point TD + explicit kick or two-point try when source rules require; OT2 series uses source two-point tries; 3OT+ alternating two-point tries. Retain engine scoring as recorded, including return TD/safety/try defensive scoring. Reg TD is engine 7-point combined outcome; show 7 points and label bundled TD/try abstraction rather than generate phantom separate PAT. Field setup for OT series/try may override post-state spot after play, so use actual adjudication and origin period, not next-series spot as gain.

## 2. Credited yardage and net punt decision

Canonical field distance is from current offense own goal. Let pre spot x in [0,100], raw engine yards r, offense t. For eligible scrimmage:
- Incomplete or interception: credited offensive yards = 0, even if engine raw turnover travel is nonzero. Interception count increments eligible passing attempts/giveaway, separate defensive return when source available.
- TD: positive credited yards = 100−x for offensive scorer, never beyond goal.
- Safety against offense: credited loss = −x if scrimmage, not more than distance to own goal; defense gets actual score. Try safety separate.
- Ordinary adjudicated same-possession scrimmage: credited = post-play endpoint − x; if post-possession flips and post-relative spot is valid same resolved endpoint, use 100−postFieldPos−x. No conversion for giveaway or TOD.
- OT SERIES: if next setup replaces resolved endpoint, use category and source preSnap/raw adjudicated movement and verified ruling to bound endpoint; eligible normal movement clamp(x+r,1,99), TD boundary 100, safety boundary 0, regulation turnover/fumble spot uses engine clamp. Distinguish turnover return from offensive movement (return not offensive yardage). If exact adjudicated endpoint cannot be established with observed evidence, creditedYards and dependent rollups BLOCKED, not derive from next setup. Two-point and kick tries have raw yards for play log but credited ordinary offense = 0.
- Punt/FG/kickoff resets no scrimmage yardage. Lost fumble is eligible rush; adjudicated gained yards from actual spot; do not turn interception travel into passing gain.

**Recommended netPuntYards decision:** measure actual adjudicated field displacement for each punt, `100 − postOpponentOwn − preOwn`, when opponent possession and spot valid after punt; label "Net punt yards (adjudicated)" and sum per team, with raw engine-generated punt yardage preserved separately. This represents engine's net changed field position, not an invented gross punt/return breakdown. Example from Phase 1: own 60, generated 48, touchback opponent own 20 → net displacement 20, raw 48. If no clear adjudicated spot, BLOCKED. Do not change punt outcomes or call this official NCAA individual punting stat. Alternative: retain raw engine yardage but label "Generated punt yards" separately and keep net BLOCKED; recommendation is adjudicated net. Chairman approval needed.

## 3. 27 team-statistic definitions (both teams independently)

| # | Field | Approved-for-review definition / unit |
|---:|---|---|
| 1 | totalPoints | Sum authoritative valid-period line score for team; cross-check SIM score ledger; scoreboard remains visible after correction |
| 2 | pointsByQuarter | Separate scores for periods 1–4 (points) |
| 3 | pointsByOvertime | Separate OT, 2OT, 3OT etc per recorded round (points), not lumped into Q4 |
| 4 | timeOfPossession | Engine teamTopSeconds, regulation football seconds only, not GL or untimed OT |
| 5 | offensiveSnaps | Count eligible standard resolved scrimmage events; never generated/pending counter or kicks/tries |
| 6 | rushingAttempts | RUN/FUMBLE_LOST/SACK/KNEEL count; NCAA-style sacks/kneels treated as rushes in legacy accounting |
| 7 | rushingYards | Sum signed credited eligible rush/sack/kneel yards |
| 8 | yardsPerRush | rushingYards/rushingAttempts, yards/attempt |
| 9 | rushingTouchdowns | Eligible offensive rushing TD plays, no defensive or try scores |
| 10 | passingAttempts | COMPLETE/INCOMPLETE/INTERCEPTION count; exclude sacks and tries |
| 11 | completions | COMPLETE count |
| 12 | completionPercentage | 100×completions/passingAttempts |
| 13 | passingYards | Sum credited completed-pass yards excluding interception travel |
| 14 | yardsPerCompletion | passingYards/completions |
| 15 | interceptionsThrown | Eligible INTERCEPTION count |
| 16 | totalOffense | rushingYards + passingYards |
| 17 | yardsPerOffensivePlay | totalOffense/offensiveSnaps |
| 18 | firstDowns | Eligible converted scrimmage gaining line to gain or offensive TD, excluding giveaway/safety/TOD; retain prior convention counting eligible TD |
| 19 | thirdDownAttempts | Eligible scrimmage with preDown=3; exclude FG, punt, try |
| 20 | thirdDownConversionsPercentage | converted third-down eligible snaps / attempts ×100; return made/attempted/percentage |
| 21 | fourthDownAttempts | Eligible scrimmage with preDown=4; exclude FG, punt, try |
| 22 | fourthDownConversionsPercentage | converted eligible fourth-down snaps/attempts ×100; return made/attempted/percentage |
| 23 | fumblesLost | Eligible FUMBLE_LOST count, not possession changes generally |
| 24 | turnovers | interceptionsThrown + fumblesLost, excludes TOD (separately report TOD) |
| 25 | punts | Count resolved PUNT events, including touchbacks |
| 26 | netPuntYards | Sum actual field displacement above, pending definition approval |
| 27 | scoringSummary | Ordered typed score entries, scoring team, period, GL, points, linked resolved play, outcome, source SIM, no duplicates |

Exact count 27/27. Denominator zero => null (render dash, not 0%). No misleading precision: yard ratios one decimal, completion/conversion percentages one decimal; raw values full precision persisted. Score integers, yard signed integer when authoritative. Fields with genuinely missing evidence are BLOCKED separately, preserving availability of unaffected authoritative scoreboard. Do not infer unmodeled player/rushing/receiving/defensive statistics. Propose additive separate FG attempts/made, OT extra-point/two-point try attempt/made, turnovers-on-downs, scoring plays and red-zone visits only if source taxonomy unequivocal and scope approved; not counted in the legacy 27.

## 4. Possession and drive ledger

One drive ID per contiguous regulation possession from known boundary; quarter changes Q1→Q2 or Q3→Q4 do not automatically close it. End on possession change, TD, FG/miss, punt/touchback, turnover, safety, TOD, halftime or final; start at observed possession field when new drive begins. OT series is separate drive-like series record keyed by round and first/second opportunity; try is linked but not counted in standard offense, later OT3+ alternate tries as explicit records (can use a series card per opportunity). If series/halftime changes while same team appears, use transition evidence, not heuristic team comparison alone. Include source start/end event seq, start/end field, play seq list, eligible snaps/yards, outcome, score change and availability. Never infer unprovided kickoff/return yards. Drive football duration only when exact boundaries and clock elapsed are observed/reconciled; exclude halftime, commercial or edit elapsed from TOP; GL elapsed if both observed timestamps with explicit label. Otherwise duration BLOCKED. Public can inspect drive/series with read-only cursor, historical selected play remains stable.

## 5. Correction and result policy (retain conservative gate)

- Open Chairman Edit freezes football and pending context; GL continues. Show actual authoritative scoreboard state and explicit temporary detail/WP block. Clean cancelled edit restores original consistent state (only if no previous saved correction).
- Any saved score, clock, period, possession, field, down/distance, TO correction, manual end or reopen is sticky per session/game; derived PBP rollup/stats/drive/WP cannot be asserted as complete authoritative simulation history. Keep prior immutable records, authorized Chairman audit may inspect labelled pre-correction prefix, but public derived detail and WP grey BLOCKED with reason and corrected scoreboard authoritative. Never reclassify corrected score as synthetic play. No clearing of correction evidence through reset, same/new seed, continuation, lock/accept. A future manual-derived reporting mode would require explicit policy and separate provenance; not approved by this design.
- Pause, delay/resume, mode/speed and lawful automatic/OT timeouts are not corrections. Missing audit or gap blocks dependent projection until verified. Preserve existing control/accept semantics; QA can never become official, no automatic SEUD publication.
- Football terminal and accepted result distinct. Reconcile valid clean final scoring/history before acceptance; if manual correction allowed by Chairman, show correction state with details BLOCKED, not fabricate stats. No automatic result edits.

## 6. Acceptance matrix

Test all 27 exact keys, field-by-field units/null/coverage; full regulation and OT series/tries; safety, defensive score, punt/touchback, FG good/no good, fumble spot, interception, sack/kneel, TOD, fourth down choices, TD goal-line clipping; 10/15-minute modes; multiple periods/OT rounds; no timing/control events counted as snaps; no pending snap counted; totals and team score/line score independently reconcile; drive start/end transitions and historical field orientation; scoring links one-to-one/correct points per team; zero denominators and source missing BLOCKED; correction sticky across edit/restart/accept; fail closed on unknown records; identical data across both UIs. No change to shared gameplay; all new reporting tests remain NOT TESTED pending implementation.

Approval requested: adjudicated net punt displacement; standard college-style scrimmage/try accounting above (including OT SERIES, excluding try attempts from ordinary stats); strict correction block; all 27 fields retained individually and extensions explicitly tagged. All remain design proposals until Chairman approves.
