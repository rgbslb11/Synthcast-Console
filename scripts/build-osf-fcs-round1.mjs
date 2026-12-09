import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {cp, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const source = 'release-assets/v5.1.0-week14/backend';
const release = 'release-assets/v5.0.8.1C-osf-fcs';
const round = Number(process.env.OSF_FCS_ROUND ?? 1);
assert.ok([1, 2, 3].includes(round));
const round3 = round === 3;
const postseason = round > 1;
// Test the Round 3 reporting fixes with the existing Round 2 slate until the new slate is approved.
const liveStatsFix = round3 || process.env.OSF_FCS_LIVE_STATS_FIX === '1';
const correctionModule = liveStatsFix ? await import(`../${release}/correction-audit.mjs`) : null;
const gameCount = round3 ? 2 : postseason ? 4 : 6;
const candidate = '0b86c0ef6a34a8f71e9469f16ce4d56e999e0538';
const runtime509 = file => execFileSync('git', [
  'show', candidate + ':release-assets/v5.0.9/backend/runtime/' + file,
], {encoding: 'utf8'});
const output = path.resolve(process.argv[2] ?? `out/osf-fcs-round${round}`);
const edge = path.join(output, 'edge');
const preview = process.env.OSF_FCS_PREVIEW === '1';
const route = `v5.0.8.1C/osf-fcs/round-${round}` + (preview ? '-preview' : '');
const ui = path.join(output, 'pages', route);
const sessionPrefix = `osf-fcs-2026-r${round}-`;
const session = sessionPrefix + (postseason && preview ? 'preview' : 'operating');
const schema = `osf_fcs_2026_r${round}` + (postseason && preview ? '_preview' : '');
const slug = `gamecast-v5-0-8-1c-osf-fcs-r${round}` + (preview ? '-preview' : '');
const engineVersion = postseason ? `GC-OSF-FCS-2026-R${round}-V5.0.9` : 'GC-OSF-FCS-2026-R1-V5.0.8.1C';
const gamePattern = round3 ? 'FCS-2026-G042[45]' : postseason ? 'FCS-2026-G042[0-3]' : 'FCS-2026-G041[4-9]';
const slate = JSON.parse(await readFile(`${release}/round-${round}.json`, 'utf8'));
if (round3) {
  const ratingFile = process.env.OSF_FCS_ROUND3_RATINGS ?? `${release}/round-3-ratings.json`;
  const ratings = JSON.parse(await readFile(ratingFile, 'utf8'));
  assert.ok(typeof ratings.source === 'string' && ratings.source.trim(), 'Rating provenance is required');
  assert.equal(Object.keys(ratings.teams ?? {}).length, gameCount * 2);
  slate.ratingsSource = ratings.source;
  for (const game of slate.games) {
    for (const team of [game.away,game.home]) {
      for (const field of ['overall','offense','defense']) team[field] = ratings.teams[team.id]?.[field];
    }
  }
}
const pregame = postseason ? {
  homeFieldElo: slate.homeFieldElo,
  games: Object.fromEntries(slate.games.map(game => [game.id, {favorite:game.home.name, percent:game.forecast?.pregamePercent ?? game.pregamePercent, forecast:game.forecast}])),
} : JSON.parse(await readFile(`${release}/pregame-reference.json`, 'utf8'));
const teams = slate.games.flatMap(game => [game.away, game.home]);

assert.equal(slate.games.length, gameCount);
assert.equal(new Set(slate.games.map(game => game.id)).size, gameCount);
assert.equal(new Set(teams.map(team => team.id)).size, gameCount * 2);
assert.equal(new Set(teams.map(team => team.name)).size, gameCount * 2);
assert.equal(new Set(slate.games.map(game => game.home.seed)).size, gameCount);
assert.equal(pregame.homeFieldElo, 55);
assert.equal(Object.keys(pregame.games).length, slate.games.length);
for (const game of slate.games) {
  assert.match(game.id, new RegExp(`^${gamePattern}$`));
  assert.ok((round3 ? ['SEN','EBC'] : postseason ? ['SEN'] : ['EBCOTT']).includes(game.network));
  assert.match(game.kickoffET, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
  assert.ok(game.home.seed >= (postseason ? 1 : 3) && game.home.seed <= (postseason ? 4 : 8));
  if (round3) {
    assert.ok(Number.isFinite(game.forecast?.expectedHomeMargin) && game.forecast.expectedHomeMargin > 0 && game.forecast.expectedHomeMargin <= 200);
    assert.ok(Number.isFinite(game.forecast?.pregamePercent) && game.forecast.pregamePercent >= 50 && game.forecast.pregamePercent < 100);
  }
  const prior = pregame.games[game.id];
  assert.ok(prior && [game.away.name, game.home.name].includes(prior.favorite));
  assert.ok(Number.isFinite(prior.percent) && prior.percent >= 50 && prior.percent <= 100);
}
for (const team of teams) {
  assert.match(team.id, /^\d{6}$/);
  if (!postseason || team.record !== null) assert.match(team.record, /^\d+–\d+$/);
  for (const key of ['overall', 'offense', 'defense']) assert.ok(Number.isFinite(team[key]) && team[key] >= 0 && team[key] <= 100);
}

async function files(directory) {
  const entries = await readdir(directory, {withFileTypes: true});
  const groups = await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(path.join(directory, entry.name))
    : [path.join(directory, entry.name)]));
  return groups.flat();
}

function namespace(contents) {
  return contents.replaceAll('gamecast_v510_w14', schema)
    .replaceAll('w14v510-production', session)
    .replaceAll('w14v510-', sessionPrefix)
    .replaceAll('gamecast-v5-1-week14', slug)
    .replaceAll('^G[0-9]{4}$', `^${gamePattern}$`)
    .replaceAll('WEEK14_SOURCE_UNAVAILABLE', 'OSF_FCS_SOURCE_UNAVAILABLE')
    .replaceAll('W14_SCOPE_REQUIRED', 'OSF_FCS_SCOPE_REQUIRED')
    .replaceAll('W14_SOURCE_REQUIRED', 'OSF_FCS_SOURCE_REQUIRED');
}

function requiredReplace(contents, before, after) {
  assert.ok(contents.includes(before), `The baseline changed at ${before}`);
  return contents.replace(before, after);
}

await mkdir(edge, {recursive: true});
await mkdir(ui, {recursive: true});
await cp(`${source}/edge`, edge, {recursive: true});
const edgeChanges = new Set([
  'index.ts', 'delivery/projection.mjs', 'probability/capture.mjs', 'probability/observer.mjs', 'probability/store.mjs',
  ...(round3 ? ['probability/pipeline.mjs'] : []),
  'reporting/field.mjs', 'reporting/normalize.mjs', 'reporting/scoreboard.mjs', 'reporting/statistics.mjs', 'runtime/engine.mjs',
]);
for (const file of await files(edge)) {
  const relative = path.relative(edge, file);
  if (!edgeChanges.has(relative)) continue;
  let contents = namespace(postseason && relative === 'runtime/engine.mjs'
    ? runtime509('engine.mjs').replaceAll('../../../week14/backend/runtime/', './').replaceAll('../../../week14/backend/src/', '../src/')
    : await readFile(file, 'utf8'));
  if (relative === 'index.ts') {
    contents = `import {boardQuery} from './board-query.mjs';\n${contents}`;
    contents = requiredReplace(contents, '^G\\d{4}$', `^${gamePattern}$`);
    contents = requiredReplace(contents, "isWorker=action==='tick';", "isWorker=action==='tick',isPublic=action==='public_board';");
    contents = requiredReplace(contents, 'if(!isWorker){\n  const token', 'if(!isWorker&&!isPublic){\n  const token');
    contents = requiredReplace(contents, "}else if(!/^[a-f0-9]{64}$/.test(req.headers.get('x-gamecast-worker')??''))", "}else if(isWorker&&!/^[a-f0-9]{64}$/.test(req.headers.get('x-gamecast-worker')??''))");
    contents = requiredReplace(contents, '}else{\n   const allowed=', '}else if(!isPublic){\n   const allowed=');
    const oldBoard = /  if\(action==='board'\)\{\n[^]*?\n  \}\n/;
    assert.match(contents, oldBoard);
    contents = contents.replace(oldBoard, '');
    contents = requiredReplace(contents, '  const version=await revision(), source=await load(session,version);', `  if(isPublic||action==='board'){
   const board=await one(boardQuery,[session,isPublic]);
   if(board?.engine_version!==engine.ENGINE_VERSION||board.games?.length!==${gameCount})return answer({error:'OSF_FCS_SOURCE_UNAVAILABLE'},503);
   return answer({sessionId:session,stateVersion:Number(board.state_version),masterZulu:clock(),committedAt:new Date(board.committed_at).toISOString(),games:board.games});
  }
  const version=await revision(), source=await load(session,version);`);
    if (liveStatsFix) {
      contents = requiredReplace(contents, "    and (e->>'gameId'=$3 or e->>'gameId' is null) order by c.state_version", `    and (${correctionModule.correctionPredicate})
    and e->>'command' in ('score','clock_set','edit_commit','end','reopen_live')
    and (e->>'gameId'=$3 or e->>'gameId' is null) order by c.state_version`);
      contents = requiredReplace(contents, 'limit>250', 'limit>1000');
    }
    if (preview) contents = requiredReplace(contents, " let actor='';", " if(req.method!=='GET')return answer({error:'PREVIEW_READ_ONLY'},405);\n let actor='';");
    if (postseason) contents = requiredReplace(contents, "'launch','quarter_length',", "'launch',");
    if (round3) {
      contents = requiredReplace(contents, "import {compactView}", "import {round3HousePrior} from './probability/round3-house.mjs';\nimport {compactView,observeCapture}");
      contents = requiredReplace(contents, "   const data=await store.read", `   const game=source.games.find(g=>g.id===gameId);
   const limit=Math.min(Number(url.searchParams.get('limit')??100),250);
   if(version===0&&game.lifecycle==='UNLAUNCHED'&&Number.isSafeInteger(limit)&&limit>=1&&Number(url.searchParams.get('after')??0)===0&&!url.searchParams.has('run')&&!url.searchParams.has('through')){
    const capture=captureGame(game,{engineVersion:source.engineVersion,stateVersion:version,actionOrdinal:0,command:'pregame',observedAt:source.committedAt});
    const prior=round3HousePrior(game,capture);
    if(prior){
     const {state}=observeCapture(null,capture,{prior});
     return answer({summary:compactView(state),points:[],nextSequence:0,highWatermark:0});
    }
   }
   const data=await store.read`);
    }
    contents = requiredReplace(contents, "'W14_REQUEST'", "'OSF_FCS_R1_REQUEST'");
  }
  if (relative === 'runtime/engine.mjs') {
    contents = requiredReplace(contents, postseason ? '"GC-CCG-V5.0.9-RC1"' : '"GC-W14-OT-RC1"', JSON.stringify(engineVersion));
    contents = requiredReplace(contents, postseason ? '"CCG-SLATE-PENDING"' : '"W14-CHAIRMAN-RATINGS121"', JSON.stringify(slate.ratingsSource));
    contents = requiredReplace(contents, 'away: { name: s.away, record: "" }, home: { name: s.home, record: "" }', 'away: { name: s.away, record: s.awayRecord }, home: { name: s.home, record: s.homeRecord }');
  }
  if (relative === 'delivery/projection.mjs') {
    contents = requiredReplace(contents, "'REGULATION_ONLY','SCORE_INCLUDES_OVERTIME'", "'REGULATION_AND_OVERTIME','POSSESSION_TIME_REGULATION_ONLY'");
  }
  if (relative === 'reporting/normalize.mjs') {
    contents = `import {isOvertime,isOvertimeTimeout,overtimeSnap} from './overtime.mjs';\n${contents}`;
    contents = requiredReplace(contents, "if(!h.preSnap&&!h.adjudicated){", "if(!h.preSnap&&!h.adjudicated){\n   if(isOvertimeTimeout(h))continue;"
      + (postseason ? "\n   if(['COMMERCIAL_TIMEOUT','TEAM_TIMEOUT'].includes(h.ruling)&&validPeriod(h.period)&&finite(h.gl)&&finite(h.duration))continue;" : ''));
    contents = requiredReplace(contents, '[0,2,3,6,7,8].includes(h.points)', '([0,2,3,6,7,8].includes(h.points)||h.points===1&&isOvertime(h.period))');
    contents = requiredReplace(contents, "if(!['1','2','3','4'].includes(String(h.period)))throw Error('OVERTIME_SNAP_UNSUPPORTED');", 'const overtime=overtimeSnap(h);');
    contents = requiredReplace(contents, "if(h.ruling!=null&&", "if(!overtime&&h.ruling!=null&&");
    contents = requiredReplace(contents, 'h.originalDescription??h.desc.replace', 'overtime?.description??h.originalDescription??h.desc.replace');
    contents = requiredReplace(contents, 'let category;\n  if(', 'let category=overtime?.category;\n  if(category){ /* Tries are distinct from scrimmage plays. */ }\n  else if(');
    contents = requiredReplace(contents, "const offensive=!['PUNT','FIELD_GOAL'].includes(category),giveaway=['INTERCEPTION','FUMBLE_LOST'].includes(category);", "const offensive=!overtime?.isTry&&!['PUNT','FIELD_GOAL'].includes(category),giveaway=['INTERCEPTION','FUMBLE_LOST'].includes(category);" );
    contents = requiredReplace(contents, "const touchdown=h.desc.startsWith('TOUCHDOWN · ')", "const touchdown=overtime?.touchdown??h.desc.startsWith('TOUCHDOWN · ')");
    contents = requiredReplace(contents, 'else creditedYards=(post.possession', 'else if(overtime)creditedYards=overtime.scrimmageYards;\n   else creditedYards=(post.possession');
    contents = requiredReplace(contents, "&&!giveaway&&!safety&&", "&&!giveaway&&!safety&&!overtime?.isTurnover&&");
    contents = requiredReplace(contents, 'offensive,giveaway,touchdown,converted});', "offensive,giveaway,touchdown,converted,...(overtime?{overtimeSeries:h.overtimeSeries,scoringTeam:h.scoringTeam??null}:{})});");
  }
  if (relative === 'reporting/scoreboard.mjs') {
    contents = requiredReplace(contents, " const ot=String(game.activePeriod).includes('OT');\n", '');
    contents = contents.replaceAll('ot?null:', '').replace("ot&&['possession','downDistance','fieldPosition'].includes(k)?'OVERTIME_FIELD_UNAVAILABLE':", '');
  }
  if (relative === 'reporting/statistics.mjs') {
    contents = requiredReplace(contents, 'if(!h.preSnap){', "if(h.source==='SIM'&&!h.preSnap){");
  }
  if (relative === 'reporting/field.mjs') {
    contents = requiredReplace(contents, " if(!play&&String(game.activePeriod).includes('OT'))return {mode:'LIVE',availability:{status:'BLOCKED',reason:'OVERTIME_FIELD_UNAVAILABLE'}};\n", '');
    contents = requiredReplace(contents, "  if(!current||current.team!==p.possessingTeam||halftime){", "  const newSeries=previous&&(previous.overtimeSeries!==p.overtimeSeries||p.overtimeSeries&&previous.period!==p.period);\n  if(!current||current.team!==p.possessingTeam||halftime||newSeries){");
    contents = requiredReplace(contents, "halftime?'HALFTIME':'POSSESSION_CHANGE'", "halftime?'HALFTIME':newSeries&&!previous.overtimeSeries?'REGULATION_END':'POSSESSION_CHANGE'");
    contents = requiredReplace(contents, "  current.end=p.touchdown?100:p.ruling==='SAFETY'?0:p.postPossession===p.possessingTeam?p.postFieldPosition:100-p.postFieldPosition;\n  if(p.touchdown)current.result='TOUCHDOWN';else if(p.ruling)current.result=p.ruling;", "  current.end=p.overtimeSeries?Math.max(0,Math.min(100,p.preFieldPosition+p.creditedYards)):p.touchdown?100:p.ruling==='SAFETY'?0:p.postPossession===p.possessingTeam?p.postFieldPosition:100-p.postFieldPosition;\n  if(p.touchdown)current.result='TOUCHDOWN';else if(p.ruling&&!['PLAY','FIELD_GOAL'].includes(p.ruling))current.result=p.ruling;");
    contents = requiredReplace(contents, " if(current&&(String(period).includes('OT')||['FINAL_PENDING','LOCKED','READY','FINAL'].includes(lifecycle)))current.result='REGULATION_END';", " if(current&&['FINAL_PENDING','LOCKED','READY','FINAL'].includes(lifecycle))current.result=previous.overtimeSeries?'OVERTIME_END':'REGULATION_END';\n else if(current&&!previous.overtimeSeries&&String(period).includes('OT'))current.result='REGULATION_END';");
  }
  // Week 14's House workbook cannot authorize FCS priors.
  if (relative === 'probability/observer.mjs') {
    const houseGate = / const house=source\?\.kind==='CHAIRMAN_APPROVED_HOUSE';\n if\(house &&[^\n]+\n/;
    assert.match(contents, houseGate);
    contents = contents.replace(houseGate, '');
    contents = requiredReplace(contents, " if(!house&&(!['APPROVED_SIMULATION_ENSEMBLE','QA_FIXTURE'].includes(source?.kind)||source.kind==='QA_FIXTURE'&&!c.qaOnly))throw Error('PRIOR_SOURCE_REQUIRED');", " if(!['APPROVED_SIMULATION_ENSEMBLE','QA_FIXTURE'].includes(source?.kind)||source.kind==='QA_FIXTURE'&&!c.qaOnly)throw Error('PRIOR_SOURCE_REQUIRED');");
    const houseValidation = / if\(house\)\{\n[^]*? \}else if\(/;
    assert.match(contents, houseValidation);
    contents = contents.replace(houseValidation, ' if(');
    if (round3) {
      contents = requiredReplace(contents, " const source=p.source;", " const source=p.source;\n const round3House=source?.kind==='OSF_FCS_ROUND3_HOUSE';");
      contents = requiredReplace(contents, " if(!['APPROVED_SIMULATION_ENSEMBLE'", " if(!round3House&&(!['APPROVED_SIMULATION_ENSEMBLE'");
      contents = requiredReplace(contents, "&&!c.qaOnly)throw", "&&!c.qaOnly))throw");
      contents = requiredReplace(contents, " if(typeof source.id", ` if(round3House){
  if(c.sessionId!==${JSON.stringify(session)}||p.favoriteTeamId!==c.homeTeamId||!Number.isFinite(p.pregameProbability)||p.pregameProbability<0.5||p.pregameProbability>=1||p.pregameMargin<=0||source.id!==${JSON.stringify(slate.forecastSource)})throw Error('PRIOR_SOURCE_REQUIRED');
  if(source.contextHash!==c.contextHash)throw Error('PRIOR_CONTEXT_MISMATCH');
  return structuredClone(p);
 }
 if(typeof source.id`);
      contents = requiredReplace(contents, "else {probability=result.probability;", `else {
   const houseKickoff=chosen.source.kind==='OSF_FCS_ROUND3_HOUSE'&&input.kind==='kickoff';
   probability=houseKickoff?chosen.pregameProbability:result.probability;
   if(houseKickoff)trace={...trace,housePregameProbability:probability};
   `);
    }
  }
  if (relative === 'probability/pipeline.mjs' && round3) {
    contents = `import {round3HousePrior} from './round3-house.mjs';\n${contents}`;
    contents = requiredReplace(contents, 'await store.prior(sessionId,c.gameId,c.runId,source.stateVersion)', 'round3HousePrior(source.games.find(game=>game.id===c.gameId),c)');
    contents = requiredReplace(contents, 'await store.prior(sessionId,g.id,g.runId,source.stateVersion+1)', 'round3HousePrior(g,c)');
  }
  await writeFile(file, contents);
}
await cp(`${release}/overtime-reporting.mjs`, path.join(edge, 'reporting/overtime.mjs'));
if (postseason) await writeFile(path.join(edge, 'runtime/game-timing.mjs'), runtime509('game-timing.mjs'));
await writeFile(path.join(edge, 'board-query.mjs'),
  (await readFile(`${release}/board-query.mjs`, 'utf8')).replaceAll('osf_fcs_2026_r1', schema)
    .replace("'homeSeed', g->'homeSeed'", "'homeSeed', g->'homeSeed', 'awaySeed', g->'awaySeed'")
    .replace("then '{}'::jsonb else", round3 ? "then jsonb_build_object('lineScore', scores.periods) else" : "then '{}'::jsonb else")
    .replace(') totals from jsonb_each', round3 ? ') totals, jsonb_object_agg(key, value) periods from jsonb_each' : ') totals from jsonb_each'));

const power = Object.fromEntries(teams.map(({name, overall, offense, defense}) => [name, {overall, offense, defense}]));
await writeFile(path.join(edge, 'runtime/power.mjs'), `export const POWER_SOURCE_VERSION = ${JSON.stringify(slate.ratingsSource)};\nexport const TEAM_POWER = ${JSON.stringify(power, null, 2)};\n`);

let sql = namespace(await readFile(`${source}/schema.sql`, 'utf8'));
sql = requiredReplace(sql, 'jsonb_array_length(p_games) <>57', `jsonb_array_length(p_games) <>${gameCount}`);
if (liveStatsFix) {
  sql = requiredReplace(sql, 'commit;', `create index source_correction_revisions
 on ${schema}.source_commits (session_id,state_version)
 where ${correctionModule.correctionPredicate};
commit;`);
}
await writeFile(path.join(output, 'schema.sql'), sql);
if (postseason && !preview) {
  const scheduler = (await readFile(`${release}/scheduler.sql`, 'utf8'))
    .replaceAll('osf_fcs_2026_r1', schema).replaceAll('osf-fcs-2026-r1', `osf-fcs-2026-r${round}`)
    .replaceAll('gamecast-v5-0-8-1c-osf-fcs-r1', slug).replaceAll('Round 1', slate.round);
  await writeFile(path.join(output, 'scheduler.sql'), scheduler);
}

const engine = await import(pathToFileURL(path.join(edge, 'runtime/engine.mjs')).href);
const eastern = new Intl.DateTimeFormat('en-CA', {timeZone: slate.timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit'});
const games = slate.games.map(({id, kickoffET, network, away, home, forecast}) => {
  const kickoffZulu = new Date(`${slate.date}T${kickoffET}:00-05:00`).toISOString();
  const parts = Object.fromEntries(eastern.formatToParts(new Date(kickoffZulu)).map(({type, value}) => [type, value]));
  assert.equal(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`, `${slate.date}T${kickoffET}`);
  return engine.initialGame({
    id, sessionId: session, date: slate.date, kickoffET, kickoffZulu, network,
    canonicalWeek: slate.round, competition: slate.competition, venueDesignation: 'HOME', neutral: false,
    away: away.name, awayCode: away.id, awayRecord: away.record, awaySeed: away.seed ?? null,
    ...(postseason ? {gameType:'PLAYOFF', launchMode:'MANUAL', homeFieldElo:pregame.homeFieldElo} : {}),
    ...(forecast ? {houseForecast: {...forecast, source:slate.forecastSource}} : {}),
    home: home.name, homeCode: home.id, homeRecord: home.record, homeSeed: home.seed,
  });
});
assert.ok(games.every(game => game.powerReady && game.lifecycle === 'UNLAUNCHED'));
await writeFile(path.join(output, 'genesis.json'), `${JSON.stringify({session, schema, slug, route, engineVersion, games}, null, 2)}\n`, {mode: 0o600});

if (round3) {
  const {captureGame} = await import(pathToFileURL(path.join(edge, 'probability/capture.mjs')).href);
  const {hash} = await import(pathToFileURL(path.join(edge, 'delivery/projection.mjs')).href);
  const approved = Object.fromEntries(games.map(game => [game.id, {
    forecastHash: hash(game.houseForecast),
    contextHash: captureGame(game, {engineVersion}).contextHash,
  }]));
  await writeFile(path.join(edge, 'probability/round3-house.mjs'), `import {hash} from '../delivery/projection.mjs';
const approved = ${JSON.stringify(approved, null, 2)};
export function round3HousePrior(game, capture) {
  const forecast = game?.houseForecast;
  const entry = approved[capture.gameId];
  if (!entry || game?.id !== capture.gameId || !forecast || hash(forecast) !== entry.forecastHash) return null;
  return {
    favoriteTeamId: capture.homeTeamId, otherTeamId: capture.awayTeamId,
    pregameProbability: forecast.pregamePercent / 100, pregameMargin: forecast.expectedHomeMargin,
    source: {kind:'OSF_FCS_ROUND3_HOUSE', id:forecast.source, contextHash:entry.contextHash},
  };
}
`);
}

const staticSource = 'public/v5.1.0';
if (round3) await cp(`${release}/public-line-score.mjs`, path.join(ui, 'public-line-score.mjs'));
if (liveStatsFix) await cp(`${release}/live-stats-ui.mjs`, path.join(ui, 'live-stats-ui.mjs'));
await writeFile(path.join(ui, 'board-refresh.mjs'), (await readFile(`${release}/board-refresh.mjs`, 'utf8'))
  .replace('board.games.length !== 6', `board.games.length !== ${gameCount}`).replace('Round 1', slate.round));
for (const name of ['auth.mjs', 'review.css', 'detail-view.css', 'desktop-product.css', 'synthcast-s.png']) {
  await cp(`${staticSource}/review/${name}`, path.join(ui, name));
}
for (const file of await files(`${staticSource}/week14`)) {
  const name = path.basename(file);
  let contents = namespace(await readFile(file, 'utf8'));
  if (name === 'index.html' || name === 'app.mjs') {
    contents = contents.replaceAll('5.1 WEEK 14', '5.0.8.1C · OSF-FCS ROUND 1')
      .replaceAll('5.1 · WEEK 14', '5.0.8.1C · OSF-FCS ROUND 1')
      .replaceAll('5.1 Week 14', '5.0.8.1C OSF-FCS Round 1')
      .replaceAll('WEEK 14 · 57 scheduled games', '2026–27 OSF FCS PLAYOFFS · ROUND 1 · 6 GAMES')
      .replaceAll('Week 14', 'OSF-FCS Round 1')
      .replaceAll("'gc510-week14-production'", 'storageKey')
      .replaceAll('board.games.length!==57', 'board.games.length!==6')
      .replaceAll('#game=G9001', '#board');
  }
  if (name === 'app.mjs') {
    const {playAttributes} = JSON.parse(await readFile('release-assets/v5.1.0/data-contract.v1.json', 'utf8'));
    contents = requiredReplace(contents, "fixtures={contract:'GC-STATS-1'};", `fixtures={contract:{playAttributes:${JSON.stringify(playAttributes)}}};`);
    contents = requiredReplace(contents, 'Snaps, yards and efficiency cover regulation only; score includes overtime.', 'Snaps, yards, efficiency and scoring include overtime. Time of possession uses the regulation game clock.');
    contents = requiredReplace(contents, "const $=s=>", "const publicView=document.body.hasAttribute('data-public-scoreboard');\nconst storageKey=publicView?'gamecast-osf-fcs-round1-public':'gamecast-osf-fcs-round1';\nconst $=s=>");
    contents = requiredReplace(contents, "const selected=()=>new URLSearchParams", "const selected=()=>publicView?null:new URLSearchParams");
    contents = requiredReplace(contents, "const name=t=>s?teamName(s,t):g[t===0?'away':'home']??'Team unavailable';", "const name=t=>{const team=s?teamName(s,t):g[t===0?'away':'home']??'Team unavailable';const seed=t===0?g.awaySeed:g.homeSeed;return seed?`(${seed}) ${team}`:team;};");
    contents = requiredReplace(contents, "?.record??'Record unavailable'", "?.record??g[t?'homeRecord':'awayRecord']??'Record unavailable'");
    const oldLabel = /function statusLabel\(g,d\)\{[^\n]*\}/;
    assert.match(contents, oldLabel);
    contents = contents.replace(oldLabel, "function statusLabel(g,d){return d?.availability.status==='BLOCKED'?'':boardLabel(g,period,clock);}");
    contents = requiredReplace(contents, "st?.[t]?.totalPoints??g.score?.[t]", "g.score?.[t]??st?.[t]?.totalPoints");
    contents = requiredReplace(contents, "${denied?'<span class=\"stats-unavailable\"", "${publicView?'':denied?'<span class=\"stats-unavailable\"");
    contents = requiredReplace(contents, "const sourceTimes=[...state.data.values()].map(d=>d.generatedAt).filter(t=>Number.isFinite(Date.parse(t))).sort();", '');
    contents = requiredReplace(contents, "sourceTimes.at(-1)??'Unavailable'", "state.boardCommittedAt??'Unavailable'");
    const refresh = await readFile(`${release}/${liveStatsFix ? 'live-stats-refresh.js' : 'refresh-app.js'}`, 'utf8');
    const oldRefresh = /async function refresh\(\)\{[^]*?(?=function resetConnection\()/;
    assert.match(contents, oldRefresh);
    contents = contents.replace(oldRefresh, () => refresh + '\n');
    contents = `import {boardLabel,boardConnection,validateBoard} from './board-refresh.mjs';\nconst pregameReference=${JSON.stringify(pregame.games)};\n${contents}`;
    contents = requiredReplace(contents, 'function resetConnection(){controller?.abort();', 'function resetConnection(){controller?.abort();detailRequest?.abort();state.stateVersion=undefined;state.boardCommittedAt=null;');
    contents = requiredReplace(contents, 'renderDetail();$(\`#tab-', 'renderDetail();void refreshDetail();$(\`#tab-');
    contents = requiredReplace(contents, 'const prior=wp?.status', "const reference=pregameReference[id];\n const referenceLine=reference?'<p>Approved pregame reference · '+esc(reference.favorite)+' '+reference.percent.toFixed(1)+'% · HFA 55 Elo</p>':'';\n const prior=wp?.status");
    contents = requiredReplace(contents, '</h3>\'+prior+options.map', '</h3>\'+referenceLine+prior+options.map');
    if (preview) {
      const commandControls = /function renderControls\(id\)\{[^]*?(?=document.addEventListener\('click',async)/;
      assert.match(contents, commandControls);
      contents = contents.replace(commandControls, () => `function renderControls(id){
 const p=pregameReference[id];
 if(!gameById(id)||!state.token)return;
 const reference=p?' · Approved pregame reference · '+esc(p.favorite)+' '+p.percent.toFixed(1)+'% · HFA 55 Elo':'';
 $('#detail-content').insertAdjacentHTML('afterbegin','<p class="notice">Read-only preview'+reference+'</p>');
}
`);
    }
    contents = requiredReplace(contents, "state.connection='Sign in to OSF-FCS Round 1';\n$('#settings').hidden=false;render();", "state.connection=publicView?'Connecting to scoreboard':'Sign in to OSF-FCS Round 1';\n$('#settings').hidden=publicView;\n$('#settings-toggle').hidden=publicView;\nrender();\nif(publicView)queueMicrotask(refresh);");
    contents = requiredReplace(contents, 'state.token&&!document.hidden', '(publicView||state.token)&&!document.hidden');
    contents = requiredReplace(contents, '},5000);', "},5000);\ndocument.addEventListener('visibilitychange',()=>{if(!document.hidden&&(publicView||state.token))void refresh();});");
    contents = requiredReplace(contents, "headers:{Authorization:'Bearer '+state.token,", "headers:{...(publicView?{}:{Authorization:'Bearer '+state.token}),");
    contents = requiredReplace(contents, "document.title=id?", "document.title=publicView?'Synthcast Scoreboard | 5.0.8.1C OSF-FCS Round 1':id?");
  }
  if (name === 'model.mjs') {
    contents = requiredReplace(contents, 'signal,onReset=()=>{}})', 'signal,includeHistory=true,onReset=()=>{}})');
    contents = requiredReplace(contents, "limit:'100'", liveStatsFix ? "limit:includeHistory?'1000':'1'" : "limit:includeHistory?'100':'1'");
    contents = requiredReplace(contents, 'if(!available(d))return d;', 'if(!available(d)||!includeHistory)return d;');
  }
  if (name === 'app.mjs' && postseason) {
    if (!preview) contents = requiredReplace(contents, "[['launch','Launch'],['quarter_length','Quarter length']]", "[['launch','Launch']]");
    contents = contents.replaceAll('Round 1', slate.round).replaceAll('ROUND 1 · 6 GAMES', `ROUND ${round} · ${gameCount} GAMES`)
      .replaceAll('ROUND 1', slate.round.toUpperCase()).replaceAll('gamecast-osf-fcs-round1', `gamecast-osf-fcs-round${round}`);
  }
  if (name === 'app.mjs' && round3) {
    contents = `import {publicLineScore} from './public-line-score.mjs';\n${contents}`;
    contents = requiredReplace(contents, "<br>${esc(lifecycle(g)??'Lifecycle unavailable')}</p>", "${publicView?'':`<br>${esc(lifecycle(g)??'Lifecycle unavailable')}`}</p>");
    contents = requiredReplace(contents, "</div>${s?`<details data-card-details", "</div>${publicView?publicLineScore(g,name,esc,state.expanded.has(g.id)):''}${s?`<details data-card-details");
    contents = `function formatHouseForecast(reference) {
 const f=reference.forecast;
 return ' · '+['${slate.forecastSource}', esc(f.weather), esc(reference.favorite)+' '+f.spread.toFixed(1),
   'O/U '+f.total.toFixed(1)+(f.totalFlagged?'*':''), 'Expected home margin +'+f.expectedHomeMargin.toFixed(3)].join(' · ');
}
${contents}`;
    contents = requiredReplace(contents, preview ? "p.percent.toFixed(1)+'% · HFA 55 Elo'" : "reference.percent.toFixed(1)+'% · HFA 55 Elo</p>'",
      preview ? "p.percent.toFixed(1)+'% · HFA 55 Elo'+formatHouseForecast(p)" : "reference.percent.toFixed(1)+'% · HFA 55 Elo'+formatHouseForecast(reference)+'</p>'");
  }
  if (liveStatsFix && (name === 'app.mjs' || name === 'detail-view.mjs')) {
    contents = contents.replaceAll('clock(s.gameLengthClock)', 'gameLength(s.gameLengthClock)');
    contents = `import {gameLength${name === 'app.mjs' ? ',updateDrivePicker' : ''}} from './live-stats-ui.mjs';\n${contents}`;
  }
  if (round3 && name === 'detail-view.mjs') {
    contents = requiredReplace(contents, "p.kind==='pregame'||p.status==='PREGAME'", "p.kind==='pregame'||p.status==='PREGAME'||p.kind==='kickoff'");
  }
  if (liveStatsFix && name === 'detail-view.mjs') {
    const selector = /<label>Drive<select id="drive-filter">[^]*?<\/select><\/label>/;
    assert.match(contents, selector);
    contents = contents.replace(selector, '');
    contents = requiredReplace(contents, '  main=`', "  main=`${o.error?`<p class='notice' role='status'>${esc(o.error)}</p>`:''}");
  }
  if (liveStatsFix && name === 'app.mjs') {
    contents = requiredReplace(contents, " renderControls(id);", ` const data=state.data.get(id);
 const drives=available(data)?data.possessions??[]:[];
 if(available(data)&&data.hasMore===false&&state.drive!=='all'&&!drives.some(drive=>String(drive.id)===state.drive))state.drive='all';
 updateDrivePicker($('#drive-filter'),$('#drive-picker'),{visible:state.tab==='plays'&&available(data),selected:state.drive,
    drives:drives.map(drive=>[String(drive.id),'Drive '+drive.id+' · '+teamName(data.scoreboard,drive.team)+' · '+(drive.result??'In progress')])});
 renderControls(id);`);
    contents = requiredReplace(contents, "document.addEventListener('change',e=>", "$('#drive-filter').addEventListener('blur',()=>{if(selected())renderDetail();});\ndocument.addEventListener('change',e=>");
  }
  if (name === 'index.html') {
    if (liveStatsFix) contents = requiredReplace(contents, '<div id="detail-content">', '<div id="drive-picker" hidden><div class="history-toolbar"><label>Drive <select id="drive-filter"><option value="all">All drives</option></select></label></div></div><div id="detail-content">');
    if (postseason) contents = contents.replaceAll('Round 1', slate.round).replaceAll('ROUND 1', slate.round.toUpperCase());
    if (postseason || ['1','3'].includes(process.env.OSF_FCS_ROUND_NAV)) {
      const rounds = round3 || process.env.OSF_FCS_ROUND_NAV === '3' ? [1,2,3] : [1,2];
      const nav = suffix => `<nav class="surface-nav" aria-label="Playoff rounds">${rounds.map(number => {
        const href = number === round ? './' : `../round-${number}${preview && !round3 ? '-preview' : ''}/`;
        return `<a class="button" href="${href}${suffix}"${number === round ? ' aria-current="page"' : ''}>Round ${number}</a>`;
      }).join('')}</nav>`;
      await writeFile(path.join(ui, 'scoreboard.html'), contents.replace('<main ', nav('scoreboard.html') + '<main ').replace('<body>', '<body data-public-scoreboard>').replace('>StatsCenter</a>', '>Scoreboard</a>').replace('<h2>StatsCenter</h2>', '<h2>Live Scoreboard</h2>'));
      contents = contents.replace('<main ', nav('') + '<main ');
    } else await writeFile(path.join(ui, 'scoreboard.html'), contents.replace('<body>', '<body data-public-scoreboard>').replace('>StatsCenter</a>', '>Scoreboard</a>').replace('<h2>StatsCenter</h2>', '<h2>Live Scoreboard</h2>'));
  }
  await writeFile(path.join(ui, name), contents);
}

console.log(`Built ${slate.version} OSF-FCS ${slate.round} with ${games.length} games and ${teams.length} rated teams.`);
