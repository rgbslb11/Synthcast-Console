# BG 30-game schedule amendment — 2026-12-24

**Chairman-directed release gate:** Hawaii Bowl (BG0012) must have reached FINAL
(FINAL_PENDING, LOCKED, READY, or FINAL with activity FINAL) before any production activation.
No active, editing, delayed, AUTO, or ON AIR game may be present, and no blocked or
armed automatic launch may be due within the next 30 minutes. Future arms remain intact.

## Scope

- Existing 28 persisted IDs, order fields, game states, results, seeds, clock anchor and events remain intact.
- Append BG0029 and BG0030 as freshly initialized, UNLAUNCHED, unarmed BOWL games.
- The 121 ratings and DATA_VERSION OSF-BG-R5-W15 are unchanged; the version applies to the rating source.
- Team 1 / Team 2 display order, neutral-site flag, BOWL timing and simulation math stay unchanged.
- Compatibility during rollout and for old receipts: strictly validated BG0001–BG0028 or
  BG0001–BG0030, never arbitrary counts. Only controlled maintenance may expand the persisted session;
  the normal RPC cannot shrink, expand, reorder or overwrite prior game state.
- Display chronology is by true kickoff UTC, independently of stable persisted slot numbers.
- Data and seeds are deployment-only and must not be published in this repository. Supply the
  private approved `inputs.json` and locked manifest through the existing Edge Function bundle workflow.
- No production launch, final acceptance or result publication is part of this amendment.

## Controlled deployment

1. Confirm the Chairman approval, Hawaii final, quiet window, baseline release commit,
   active session identity, schema/RPC definitions, original bundle hashes and current game count.
2. Publish the BG-only compatible UI via the release-specific Pages workflow. Verify successful
   publication and all other Pages routes preserved. The compatible client accepts 28 and 30.
3. In the quiet window, apply `01_schema_expand.sql` to the verified BG project only.
   Revalidate the schema and RPCs; no session row is changed by this phase.
4. Deploy the three existing BG Edge Functions with the pinned amended source bundle,
   preserving entrypoints and existing JWT/auth settings. Verify the exact deployed files,
   and confirm the pre-existing 28-game session still loads.
5. Recheck Hawaii final and the quiet window. Generate the append script privately:
   `node build-append-sql.mjs <locked-manifest.json> <private-append.sql>`.
   Run the generated script only against the verified existing BG session. It locks the
   release-control row and session, validates IDs, count, ratings and activity; appends two
   initialized states, increments the revision and records one maintenance audit event.
   It does not advance the game clock or modify any old game or historical request/event.
6. Verify 30 unique IDs, 60 unique teams, 30 ready states; verify both additions have
   exact locked kickoffs, R5 ratings, no launched game and no armed fallback; verify the
   audit event and all three interfaces. Do not automatically launch, arm or accept either game.
7. Report the verified deployment and any unavailable acceptance checks to Gary.

Use `node --test *.test.mjs` in this directory with the private amended inputs present.
Tests are isolated/mocked, never production commands.

## Rollback

- Before append: retain existing 28-state session; revert only the staged BG UI/Edge bundle and
  execute `04_schema_rollback.sql` when safe. Preserve other releases.
- After append: use `03_rollback_append.sql` only with authorized rollback and if both additions
  are untouched, unlaunched, unarmed, with no operator or final evidence. An audit record is added;
  all prior 28 game records and clock anchor remain. Then restore exact predecessor Edge/UI bundles
  and use `04_schema_rollback.sql`. If either addition was used, decline destructive rollback;
  preserve results and use a separately approved forward repair.
- Never run the base schema initializer against the existing deployed schema.
