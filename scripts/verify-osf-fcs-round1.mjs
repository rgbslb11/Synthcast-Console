import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(process.argv[2] ?? 'out/osf-fcs-round1');
const load = file => import(pathToFileURL(path.join(root, 'edge', file)).href);
const {games, session, engineVersion, route} = JSON.parse(await readFile(path.join(root, 'genesis.json'), 'utf8'));
const {boardLabel, boardConnection, validateBoard} = await import(pathToFileURL(path.join(root, 'pages', route, 'board-refresh.mjs')).href);
const engine = await load('runtime/engine.mjs');
const {createEngineOperations} = await load('src/engine-operations.mjs');
const {buildProjection, requireScope} = await load('delivery/projection.mjs');
const {captureGame} = await load('probability/capture.mjs');
const {observeCapture} = await load('probability/observer.mjs');
const clock = () => '2026-11-28T17:00:00.000Z';
const ops = createEngineOperations({engine, clock});
const approved = [
  ['0414', '17:00', '000142', '000187', 7, 66.0, 66.1, 69.7, 47.7, 40.3, 54.8],
  ['0416', '19:00', '000156', '000171', 5, 60.7, 57.5, 65.3, 69.4, 73.6, 68.1],
  ['0417', '20:00', '000143', '000173', 3, 65.8, 65.2, 69.3, 65.2, 65.2, 71.1],
  ['0419', '21:00', '000147', '000154', 6, 56.5, 49.4, 65.9, 64.9, 56.6, 74.9],
  ['0415', '00:00', '000134', '000149', 4, 64.3, 68.0, 63.9, 78.4, 76.0, 83.5],
  ['0418', '03:00', '000133', '000127', 8, 66.8, 68.8, 68.2, 65.2, 67.1, 63.1],
];
const kickoffDates = ['28', '28', '28', '28', '29', '29'];
const asTuple = game => [game.id.slice(-4), game.kickoffZulu.slice(11, 16), game.awayCode, game.homeCode, game.homeSeed,
  ...['overall', 'offense', 'defense'].map(key => game.awayPower[key]), ...['overall', 'offense', 'defense'].map(key => game.homePower[key])];
assert.deepEqual(games.map(asTuple), approved);
assert.deepEqual(games.map(game => game.kickoffZulu.slice(8, 10)), kickoffDates);
assert.ok(games.every(game => game.powerReady && game.lifecycle === 'UNLAUNCHED' && game.network === 'EBCOTT' && game.canonicalWeek === 'Round 1'));
const board = {sessionId:session, stateVersion:2, games, committedAt:'2026-11-28T17:00:00.000Z'};
assert.doesNotThrow(() => validateBoard(board, session, 2));
assert.throws(() => validateBoard(board, session, 3), /BOARD_REVISION_REVERSED/);
assert.throws(() => validateBoard({...board, committedAt:null}, session, 2), /BOARD_CONTRACT_MISMATCH/);
assert.match(boardConnection(board, Date.parse(board.committedAt) + 24000), /^Connected/);
const airing = {...games[0], lifecycle:'ACTIVE', activity:'BREAK', period:'3', clockSeconds:120};
assert.match(boardConnection({...board, games:[airing]}, Date.parse(board.committedAt) + 24000), /^Stale/);
const format = (game) => boardLabel(game, period=>period, seconds=>seconds + 's');
assert.equal(format(airing), 'BREAK · 3 120s');
assert.equal(format({...airing, activity:'OT', period:'2OT', clockSeconds:0}), '2OT');
assert.equal(format({...airing, lifecycle:'LOCKED', activity:'FINAL'}), 'FINAL');
assert.throws(() => requireScope(session, 'G0721'));
assert.throws(() => requireScope('w14v510-production', games[0].id));

function footballState(game) {
  const stripTime = ({masterZulu, ...item}) => item;
  const {history, speed, completedAt, ...state} = game;
  return {...state, history: history.map(stripTime)};
}

let overtimeGames = 0;
for (let trial = 1; trial <= 5; trial++) {
  const draft = {state: structuredClone(games)};
  for (const game of draft.state) {
    const seed = String(trial).padStart(32, '0');
    game.seedHex = seed;
    game.rngState = engine.seedWords(seed, game.id);
    await ops.executeCommand(draft, {id: game.id, command: 'launch'});
    await ops.executeCommand(draft, {id: game.id, command: 'auto'});
  }

  const at1x = engine.project(draft.state, 9000);
  const at50x = engine.project(draft.state.map(game => ({...game, speed: 50})), 180);
  let segmented = draft.state;
  for (let tick = 0; tick < 180; tick++) segmented = engine.project(segmented, 50);
  assert.deepEqual(at1x.map(footballState), at50x.map(footballState));
  assert.deepEqual(at1x.map(footballState), segmented.map(footballState));

  for (const game of at1x) {
    assert.equal(game.lifecycle, 'FINAL_PENDING');
    assert.ok(game.history.length > 1);
    assert.ok(Object.keys(game.scores).every(period => /^(1|2|3|4|OT|[2-9]OT|[1-9][0-9]+OT)$/.test(period)));
    const audit = {sessionId: session, gameId: game.id, throughStateVersion: 2, complete: true, commands: [{stateVersion: 1, command: 'launch'}, {stateVersion: 2, command: 'advance'}]};
    const packet = buildProjection({game, audit, stateVersion: 2, engineVersion, committedAt: clock()});
    assert.equal(packet.summary.availability.status, 'AVAILABLE', `${game.id}: ${packet.summary.availability.reason}`);
    assert.equal(packet.summary.scoreboard.week, 'Round 1');
    assert.deepEqual(packet.summary.teamStatistics.map(team => team.totalPoints), [engine.total(game, 0), engine.total(game, 1)]);
    assert.equal(packet.plays.length, game.history.filter(event => event.preSnap).length);
    const overtimePlays = packet.plays.filter(play => play.overtimeSeries);
    if (overtimePlays.length) {
      overtimeGames++;
      assert.equal(packet.summary.field.ball, game.fieldPos);
      assert.equal(packet.summary.scoreboard.possession, game.possession);
      assert.ok(overtimePlays.every(play => play.resolutionClock === 0));
      assert.ok(overtimePlays.every(play => play.category !== 'EXTRA_POINT' && play.category !== 'TWO_POINT_TRY' || !play.offensive && play.creditedYards === 0));
      assert.ok(overtimePlays.every(play => packet.summary.possessions.some(drive => drive.playSequences.includes(play.sequence))));
    }
    audit.commands.push({stateVersion: 2, command: 'score'});
    assert.equal(buildProjection({game, audit, stateVersion: 2, engineVersion, committedAt: clock()}).summary.availability.reason, 'CHAIRMAN_CORRECTION');
  }
}
assert.ok(overtimeGames > 0);

const overtimePeriods = new Set();
const overtimeCategories = new Set();
for (let trial = 1; trial <= 30; trial++) {
  const game = structuredClone(games[2]);
  const draft = {state: [game]};
  game.seedHex = `overtime-${trial}`;
  game.rngState = engine.seedWords(game.seedHex, game.id);
  await ops.executeCommand(draft, {id: game.id, command: 'launch'});
  await ops.executeCommand(draft, {id: game.id, command: 'auto'});
  game.quarter = 4;
  game.activePeriod = '4';
  engine.finishPeriod(game);
  const live = engine.project([game], 180)[0];
  const audit = {sessionId: session, gameId: game.id, throughStateVersion: 1, complete: true, commands: [{stateVersion: 1, command: 'launch'}]};
  const projection = game => buildProjection({game, audit, stateVersion: 1, engineVersion, committedAt: clock()});
  assert.equal(projection(live).summary.field.ball, 75);
  const final = engine.project([live], 9000)[0];
  assert.equal(final.lifecycle, 'FINAL_PENDING');
  const {summary, plays} = projection(final);
  assert.equal(summary.availability.status, 'AVAILABLE', summary.availability.reason);
  assert.deepEqual(summary.teamStatistics.map(team => team.totalPoints), [engine.total(final, 0), engine.total(final, 1)]);
  assert.deepEqual(summary.teamStatistics.map(team => team.timeOfPossession), [0, 0]);
  assert.equal(plays.length, final.history.filter(event => event.preSnap).length);
  for (const play of plays) {
    overtimePeriods.add(play.period);
    overtimeCategories.add(play.category);
  }
}
assert.ok(['OT', '2OT', '3OT'].every(period => overtimePeriods.has(period)));
assert.ok(['EXTRA_POINT', 'TWO_POINT_TRY', 'FIELD_GOAL'].every(category => overtimeCategories.has(category)));

const capture = captureGame(games[0], {engineVersion, stateVersion: 0, actionOrdinal: 0, command: 'pregame', observedAt: clock()});
assert.equal(capture.awayTeamId, '000142');
assert.equal(capture.homeTeamId, '000187');
assert.equal(observeCapture(null, capture).record.reason, 'PREGAME_INPUTS_MISSING');
console.log(`PASS: six approved games, 12 teams, 36 rating fields, exact ET/Zulu assignments, 30 full-game fixed-seed comparisons (${overtimeGames} overtime), and FCS reporting scope.`);
console.log(`PASS: 30 forced overtime finishes, including ${[...overtimePeriods].join(', ')}, with reconciled scoring, live field, extra points and two-point tries.`);
