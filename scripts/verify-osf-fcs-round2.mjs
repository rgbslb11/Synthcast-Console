import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(process.argv[2] ?? 'out/osf-fcs-round2');
const load = relative => import(pathToFileURL(path.join(root, relative)).href);
const {games, schema, session, route, engineVersion} = JSON.parse(await readFile(path.join(root, 'genesis.json')));
const engine = await load('edge/runtime/engine.mjs');
const {buildProjection} = await load('edge/delivery/projection.mjs');
const {validateBoard} = await load(`pages/${route}/board-refresh.mjs`);
assert.match(schema, /^osf_fcs_2026_r2(?:_preview)?$/);
assert.deepEqual(games.map(({id, kickoffZulu, awayCode, homeCode}) => [id, kickoffZulu, awayCode, homeCode]), [
  ['FCS-2026-G0422','2026-12-05T17:00:00.000Z','000133','000173'],
  ['FCS-2026-G0423','2026-12-05T20:30:00.000Z','000147','000132'],
  ['FCS-2026-G0421','2026-12-06T01:00:00.000Z','000171','000149'],
  ['FCS-2026-G0420','2026-12-06T03:00:00.000Z','000142','000129'],
]);
validateBoard({sessionId:session,games,stateVersion:0,committedAt:new Date().toISOString()},session,0);
for (const file of ['index.html','scoreboard.html']) {
  const html = await readFile(path.join(root, 'pages', route, file), 'utf8');
  assert.match(html, /aria-label="Playoff rounds"/);
  assert.ok(html.includes(`href="../round-1${route.endsWith('-preview') ? '-preview' : ''}/${file === 'scoreboard.html' ? file : ''}"`));
}
const results = [];
for (const game of games) {
  assert.equal(game.timingProfile, 'POST-SEASON GAME TIMING');
  assert.equal(game.quarterLengthSeconds,600);
  assert.equal(game.lifecycle,'UNLAUNCHED');
  assert.equal(game.deadman.status,'UNARMED');
  assert.equal(game.launchMode,'MANUAL');
  assert.equal(game.network,'SEN');
  assert.equal(game.neutral,false);
  assert.equal(game.homeFieldElo,55);
  assert.ok(game.powerReady);

  const halftime = structuredClone(game);
  Object.assign(halftime,{quarter:2,activePeriod:'2',scoreboardSeconds:0});
  engine.finishPeriod(halftime);
  assert.equal(halftime.breakSeconds,1650);

  const durations = [];
  for (let seed=1; seed<=100; seed++) {
    const started = structuredClone(game);
    started.seedHex = seed.toString(16).padStart(32,'0');
    started.rngState = engine.seedWords(started.seedHex,started.id);
    engine.ensureOpeningToss(started);
    Object.assign(started,{lifecycle:'ACTIVE',auto:true});
    const final = engine.project([started],20000)[0];
    assert.equal(final.lifecycle,'FINAL_PENDING');
    const summary = buildProjection({
      game:final,engineVersion,stateVersion:1,committedAt:'2026-12-06T04:00:00Z',
      audit:{sessionId:session,gameId:game.id,throughStateVersion:1,complete:true,commands:[]},
    });
    assert.equal(summary.summary.availability.status,'AVAILABLE',summary.summary.availability.reason);
    for (const event of final.history.filter(event=>event.ruling==='COMMERCIAL_TIMEOUT')) {
      assert.equal(event.duration,210);
      assert.ok(['CHANGE_OF_POSSESSION','TEAM_TIMEOUT','REPLAY','OFFICIAL_REVIEW','INJURY','TWO_MINUTE_TIMEOUT'].includes(event.reason));
    }
    durations.push(final.glSeconds);
  }
  results.push({id:game.id, meanSeconds:durations.reduce((a,b)=>a+b,0)/durations.length,
    withinTarget:durations.filter(value=>value>=9000 && value<=9900).length});
}
console.log(JSON.stringify({engineVersion, samples:400, results},null,2));
