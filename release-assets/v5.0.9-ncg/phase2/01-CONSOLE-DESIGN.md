# Approval package 1 — Chairman Console and Public GameCenter

**Design proposal, not implemented or published.** Target 1920×1080 desktop with responsive Mobile Safari. Both surfaces have a single NCG game, not a slate list; one shared authoritative snapshot + event cursor. Fictional teams, placeholder marks, scores and probabilities in the static review screens are design fixtures only. Final teams, marks, venue, records and event configuration are BLOCKED until manifest lock. No proprietary existing interface is being cloned.

## A. Chairman desktop

The top bar contains product identity, release, sign-in/role, session, heartbeat and last committed revision. Use a compact light-grey operations workspace, high-contrast dark score strip, team-color accents from approved logo manifest. Desktop field takes roughly 65–67% of the live row; controls occupy the remaining width. No excessive gutters. Default view prioritizes live game and controls; tabs/anchors provide full detail without forcing a page reload. Layout target on a 1920×1080 display: header 60–66 px; score/clocks/line score 150–190 px; live row 250–310 px; work area occupies remaining visible viewport, with natural scroll for long history and analysis. All cards can grow without text clipping.

Eight separately tracked functional areas:

1. **Pregame:** approved event identity, date/time ET and venue/network, away/home records and logos, rating provenance, neutral/HFA/weather and timing mode, seed/run identifier only in authorized operations, readiness blockers and frozen prior preview; explicit Launch, no accidental automatic launch beyond retained deadman behavior.
2. **Live Game:** away on left / home on right, scoreboard totals, Q-by-Q including each OT round, lifecycle/activity, possession indicator, 100-yard field, line of scrimmage/line to gain, signed OWN/OPP presentation, down/distance, timeouts and independent football/GL/Master Zulu. Display untimed OT, not 0:00 regulation; period transition may occur only in engine. Pending/uncommitted plays not displayed as resolved.
3. **Game Controls:** Launch, AUTO, ON AIR (mutually exclusive), speeds 1/4/10/20/50 (AUTO-only), Pause/Resume, Delay/Resume, pre-launch quarter length/weather, deadman Arm/Disarm, manual score/clock, Chairman Edit with possession/field/down/distance/TO/period/score, edit Cancel/Commit, Final/Lock/Unlock/Accept, authorized reopen, same-seed restart and new-seed purge, overtime timeout (only when valid). Retain existing backend availability and confirmation rules. No new regulation-timeout action: regulation TO correction uses Chairman Edit. Buttons show pending receipt; stale token produces conflict/reload, not unrequested replay.
4. **Play-by-Play:** immutable newest-first list, sortable/filterable period/drive, exact resolved play identity, resolution clock/GL, pre-snap spot/down/TO evidence, description/category/gain/ruling, scoring, post-state, score; timing/control events in separate visual lane. Live update preserves selected historical play and scroll focus. Expand a play to see adjudicated state and committed sequence.
5. **Statistics:** score/period rollups, team comparison, full 27 legacy statistics plus separately approved additions. Distinct current scoreboard and derived details; null and BLOCKED visible rather than zero. Regulation TOP distinct from GL and OT. Source detail and unit labels accessible.
6. **Probability:** pregame prior/frozen model version, both sides sum to 100% (subject to display rounding), chart since kickoff with per-play highlights, current probability, change in percentage points and event association, OT view, calibration status, explicit BLOCKED grey after correction. No browser model.
7. **Analysis:** score differential, remaining opportunities, recent eligible snaps/gain/efficiency, drive outcomes and probability changes; deterministic explanation from recorded event and approved model feature comparison, not inferred player intent or causal certainty.
8. **Operations:** server version, heartbeat, commit revision, scheduler state, outbox/projection lag, command receipts, run audit, recovery, correction evidence and authorized export. Existing acceptance protections; QA_ONLY and production labels never conflated.

### Chairman layout states

- **UNLAUNCHED:** matching manifest and prior readiness; field empty/disabled until authority supplies possession. Show schedule and pregame WP only if valid. Set quarter length (600/900) and authorized weather only prelaunch.
- **ACTIVE:** update from committed revision; distinguish football-clock state, play clock if source-supported, commercial activity, halftime, pause/delay. Never treat stale UI as currently true; show last verified revision and data age.
- **EDIT:** freeze football UI and render GL as authoritative; preview correction fields, confirm and submit once. Preserve old history; correction cannot rewrite play records. Open edit blocks unsupported details/WP; cancellation restores only if there was no material correction.
- **OT:** display OT/2OT/3OT, series/try state, allotted TOs, untimed field (OWN/OPP consistent). Scoreboard clock does not count down.
- **FINAL_PENDING/LOCKED/READY:** explicitly distinguish football final, locked awaiting acceptance and accepted result. QA cannot accept or publish. Buttons reflect authorization and current revision.
- **DISCONNECTED:** no authority to command on stale data; show last verified snapshot, pending command uncertainty and retry/reconcile via receipt.

## B. Public desktop

Separate unauthenticated read-only page. Top score strip with team marks, entering records, live score, period, clock, line score, possession and timeouts; game metadata (official kickoff/date, network and venue). No auth token, seed, pending outcome, mode controls, private operator events or working Chairman navigation. Both views show same committed game/score revision; when derived sections lag, show BLOCKED/UPDATING at their own source watermark instead of combining inconsistent data.

Six separately exposed sections: **Live Game**, **Play-by-Play**, **Box Score**, **Drives**, **Win Probability**, **Analysis**. Default has wide field and probability side panel, then latest resolved plays, comparison rollup and drive log. Full details accessible without reload. Overlays never obscure field marker; use explicit team labels as well as color. Finals preserve accepted state semantics and immutable history; public no write endpoints.

## C. Mobile layout

At 390 px reference: 3-column compressed team/clock/team strip, line-score table on next row, NCG metadata then field (horizontal full width, fixed orientation), stacked controls for Chairman (wrap 5 acceleration controls, confirm destructive correction actions), WP and details. Tab strip scrolls horizontally; page itself must not horizontally overflow. Touch targets >=44 CSS px for production interactive controls; compact static fixture controls are layout placeholders and may be refined. No reliance on hover. Critical scoreboard remains visible while scrolling through detail if device height permits without covering content; no fixed-height traps. At 768–1100 px adapt two-column cards before one-column collapse. Support keyboard focus, aria labels, contrast and reduced motion; colors not sole status signals. Use actual Mobile Safari in Phase 5, not Chromium mobile emulation alone.

## D. Field and chart semantics

- Canonical field x=fieldPos if away possession; x=100−fieldPos if home; away end zone at left, home at right. fieldPos is distance from current offense's own goal. OWN n if n<50; 50 at midfield; OPP (100−n) if n>50. Line to gain min(100, fieldPos+distance), same offense-relative conversion. On possession flip, do not draw an impossible cross-field movement. Live ball separate from selected historical pre/post field views.
- Resolve events display actual source period and clock. At OT series ends, label next setup separately from adjudicated endpoint; never render a fake extra regulation period. A blocked/missing spot is not mapped to OWN 25.
- WP chart uses append-only observations from same release/game/run/model/source identity, labels event/period and time, breaks line at missing or BLOCKED gaps, does not bridge corrections or run changes. Show estimate vs exact football-terminal 0/1; distinguish result acceptance. Public and Chairman see same WP record.
- Default UI displays score as integer, times MM:SS (GL HH:MM:SS and Master Zulu UTC), stats unit/denominator, percentage points rather than percent changes. Mobile score remains readable.

## E. Design artifacts and acceptance

Static review artifacts: [Chairman](design/review/chairman.html), [Public](design/review/public.html), [shared stylesheet](design/review/ncg-review.css), [local fixture visualization](design/review/ncg-review.js). Download/clone the three shared files with each HTML page and open locally; no hosted preview/Pages publish. These are intentionally not operational: controls disabled, no backend/API, no live probability and no credentials. The prototype is an initial visual direction, not an exhaustive screen-state implementation.

Acceptance: approve information density, light operations shell/dark score strip, fixed field orientation, eight Chairman areas and six public sections; approve mobile stack and navigation. Fixture HTML will be statically checked; full browser/mobile render and authenticated/end-to-end behavior remain NOT TESTED because the local browser binary is unavailable. Phase 3 must not bind live production or treat visual rendering as gameplay validation.
