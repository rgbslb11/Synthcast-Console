/* Operator-only: deployment inputs are supplied privately; never commit generated
 * state, seeds, input ratings or the rendered SQL. This script never calls a live API.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import inputs from '../../inputs.json' with {type:'json'};
import {initializeGameSlot,DATA_VERSION} from '../../backend/src/board.mjs';
const [manifestPath,outputPath]=process.argv.slice(2);
assert(manifestPath&&outputPath,'Usage: node build-append-sql.mjs <private locked manifest> <private output.sql>');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
assert.equal(DATA_VERSION,'OSF-BG-R5-W15');
assert.equal(inputs.games.length,30);
assert.equal(Object.keys(inputs.ratings).length,121);
assert.equal(manifest.rows.length,2);
assert.match(manifest.master_sha256,/^[a-f0-9]{64}$/);
assert.match(manifest.inventory_sha256,/^[a-f0-9]{64}$/);
assert.equal(manifest.rating_source,DATA_VERSION);
assert.deepEqual(manifest.rows.map(x=>x.slot),inputs.games.slice(28));
assert.deepEqual(manifest.rows.map(x=>x.slot.id),['BG0029','BG0030']);
assert.deepEqual(manifest.rows.map(x=>x.masterRef),['OSF26-NCFP-10','OSF26-NCFP-36']);
const states=inputs.games.slice(28).map(initializeGameSlot);
for(const g of states){
  assert(g.neutral&&g.powerReady&&!g.qaOnly&&!g.auto&&!g.onAir&&!g.launchedAt&&!g.completedAt);
  assert.equal(g.lifecycle,'UNLAUNCHED');
  assert.equal(g.deadman.status,'UNARMED');
  assert.equal(g.quarterLengthSeconds,600);
  assert.equal(g.glSeconds,0);
  assert.equal(g.powerSourceVersion,DATA_VERSION);
}
const evidence={amendment_id:'OSF-BG-20261224-SLATE30-R1',master_sha256:manifest.master_sha256,
  inventory_sha256:manifest.inventory_sha256,ids:states.map(g=>g.id),master_refs:manifest.rows.map(x=>x.masterRef),
  kickoff_zulu:states.map(g=>g.kickoffZulu),rating_source:DATA_VERSION};
const template=fs.readFileSync(new URL('02_append_session.sql.template',import.meta.url),'utf8');
const json=JSON.stringify(states); assert(!json.includes('$bg_addition$'));
const sql=template.replace('__BG_APPROVED_STATES__',json)
  .replace('__BG_EVIDENCE__',JSON.stringify(evidence))
  .replace('__BG_SESSION_SLUG__','bg509-2026121600000001');
assert(!sql.includes('__BG_APPROVED_STATES__')&&!sql.includes('__BG_EVIDENCE__'));
fs.writeFileSync(outputPath,sql,{mode:0o600,flag:'wx'});
console.log('Prepared private append SQL: two unlaunched states; no live writes.');
