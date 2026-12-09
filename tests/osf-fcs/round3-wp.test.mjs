import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';

test('both Round 3 games use their own House prior and publish new WP during play', async t => {
  const out = await mkdtemp(join(tmpdir(), 'osf-fcs-r3-wp-'));
  t.after(() => rm(out, {recursive:true, force:true}));
  execFileSync(process.execPath, ['scripts/build-osf-fcs-round1.mjs', out], {
    env:{...process.env, OSF_FCS_ROUND:'3', OSF_FCS_PREVIEW:'0'},
  });
  const load = path => import(pathToFileURL(join(out, path)).href);
  const genesis = JSON.parse(await readFile(join(out, 'genesis.json'), 'utf8'));
  const {createWpPipeline} = await load('edge/probability/pipeline.mjs');
  const {captureGame} = await load('edge/probability/capture.mjs');
  const {observeCapture} = await load('edge/probability/observer.mjs');
  const {round3HousePrior} = await load('edge/probability/round3-house.mjs');
  const engine = await load('edge/runtime/engine.mjs');
  const {createEngineOperations} = await load('edge/src/engine-operations.mjs');
  const {session:sessionId, engineVersion} = genesis;
  const expected = new Map([
    ['FCS-2026-G0424', {team:'000149', probability:.697, margin:5.156}],
    ['FCS-2026-G0425', {team:'000132', probability:.638, margin:3.524}],
  ]);
  assert.equal(genesis.games.length, expected.size);
  for (const game of genesis.games) {
    game.seedHex = '0123456789abcdef0123456789abcdef';
    engine.reset(game, false, 'WP test');
  }
  const draft = {state:structuredClone(genesis.games)};
  const captures = (games, stateVersion, actionOrdinal, command, observedAt) =>
    games.map(game => captureGame(game, {engineVersion,stateVersion,actionOrdinal,command,observedAt}));
  const sources = [{sessionId, engineVersion, stateVersion:0, games:structuredClone(draft.state)}];
  let progress = -1;
  const states = new Map(), journal = new Map(genesis.games.map(game => [game.id, []]));
  const store = {
    load:async () => [...states].map(([game_id,state]) => ({game_id,state:structuredClone(state)})),
    progress:async () => progress,
    commit:async ({expectedProgress, sourceVersion, updates}) => {
      assert.equal(expectedProgress, progress);
      for (const {state,record} of updates) {
        journal.get(record.gameId).push(structuredClone(record));
        states.set(record.gameId, structuredClone(state));
      }
      progress = sourceVersion;
      return {sourceVersion, records:updates.length};
    },
  };
  const buildPipeline = () => createWpPipeline({
    store, readSource:async (_,v) => structuredClone(sources[v]), sourceVersion:async () => sources.length - 1,
  });
  let timestamp = Date.parse('2026-12-11T23:00:00Z');
  const clock = () => new Date(timestamp).toISOString();
  const ops = createEngineOperations({engine,clock});
  async function commit(result) {
    const stateVersion = sources.length;
    const events = result.events.filter(e => e.type !== 'V508_FOOTBALL_RECORD').map((e,ordinal) => {
      const games = e.gameId ? draft.state.filter(game => game.id === e.gameId) : draft.state;
      const command = e.type.slice(5).toLowerCase();
      return {command, wpCaptures:captures(games, stateVersion, ordinal, command, clock())};
    });
    sources.push({sessionId,engineVersion,stateVersion,games:structuredClone(draft.state),commits:[{events}]});
  }
  const pipeline = buildPipeline();
  await pipeline.sample(sessionId,clock);
  for (const game of draft.state) {
    const row = expected.get(game.id);
    const state = states.get(game.id);
    assert.equal(state.status,'PREGAME',game.id);
    assert.equal(state.probability.toFixed(3),row.probability.toFixed(3),game.id);
    assert.equal(state.input.favoriteTeamId,row.team,game.id);
    assert.equal(state.input.pregameMargin,row.margin,game.id);
    const [capture] = captures([game],0,0,'pregame',clock());
    const changed = {...game,houseForecast:{...game.houseForecast,pregamePercent:90}};
    assert.equal(round3HousePrior(changed,capture),null);
    const prior = round3HousePrior(game,capture);
    assert.equal(observeCapture(null,{...capture,contextHash:'wrong'},{prior}).record.reason,'PRIOR_CONTEXT_MISMATCH');
    await commit(await ops.executeCommand(draft,{id:game.id,command:'launch'}));
    await commit(await ops.executeCommand(draft,{id:game.id,command:'auto'}));
  }
  timestamp += 5000;
  await buildPipeline().sample(sessionId,clock);
  for (const [id,row] of expected) {
    const kickoff = journal.get(id).find(observation => observation.kind === 'kickoff');
    assert.equal(kickoff.status,'ESTIMATED',id);
    assert.equal(kickoff.probability.toFixed(3),row.probability.toFixed(3),id);
  }
  for (let i=0;i<20;i++) {
    timestamp += 15000;
    await commit(await ops.advance(draft,{seconds:15}));
    const before = JSON.stringify(sources.at(-1));
    await buildPipeline().sample(sessionId,clock);
    assert.equal(JSON.stringify(sources.at(-1)),before);
  }
  for (const [id,row] of expected) {
    const observations = journal.get(id);
    const first = observations.find(observation => observation.kind === 'first_observed_gameplay');
    assert.equal(first.status,'ESTIMATED',id);
    assert.equal(first.input.favoriteTeamId,row.team,id);
    assert.equal(first.input.pregameMargin,row.margin,id);
    assert.ok(first.probability > 0 && first.probability < 1,id);
    const live = observations.filter(observation => observation.kind === 'poll' && observation.throughEventSequence > first.throughEventSequence);
    assert.ok(new Set(live.map(observation => observation.probability)).size > 1,id);
    assert.ok(live.every(observation => observation.status === 'ESTIMATED'),id);
    const head = states.get(id);
    const overridden = observeCapture(head,{...head.capture,command:'score',stateVersion:head.stateVersion+1});
    assert.equal(overridden.record.probability,null,id);
    assert.equal(overridden.record.reason,'CHAIRMAN_CORRECTION',id);
    t.diagnostic(`${id} first gameplay ${(first.probability*100).toFixed(1)}%, ${live.length} subsequent observations`);
  }
});
