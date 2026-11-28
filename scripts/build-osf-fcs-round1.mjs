import assert from 'node:assert/strict';
import {cp, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const source = 'release-assets/v5.1.0-week14/backend';
const release = 'release-assets/v5.0.8.1C-osf-fcs';
const output = path.resolve(process.argv[2] ?? 'out/osf-fcs-round1');
const edge = path.join(output, 'edge');
const route = 'v5.0.8.1C/osf-fcs/round-1';
const ui = path.join(output, 'pages', route);
const session = 'osf-fcs-2026-r1-operating';
const schema = 'osf_fcs_2026_r1';
const slug = 'gamecast-v5-0-8-1c-osf-fcs-r1';
const engineVersion = 'GC-OSF-FCS-2026-R1-V5.0.8.1C';
const gamePattern = 'FCS-2026-G041[4-9]';
const slate = JSON.parse(await readFile(`${release}/round-1.json`, 'utf8'));
const teams = slate.games.flatMap(game => [game.away, game.home]);

assert.equal(slate.games.length, 6);
assert.equal(new Set(slate.games.map(game => game.id)).size, 6);
assert.equal(new Set(teams.map(team => team.id)).size, 12);
assert.equal(new Set(teams.map(team => team.name)).size, 12);
assert.equal(new Set(slate.games.map(game => game.home.seed)).size, 6);
for (const game of slate.games) {
  assert.match(game.id, new RegExp(`^${gamePattern}$`));
  assert.equal(game.network, 'EBCOTT');
  assert.match(game.kickoffET, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
  assert.ok(game.home.seed >= 3 && game.home.seed <= 8);
}
for (const team of teams) {
  assert.match(team.id, /^\d{6}$/);
  assert.match(team.record, /^\d+–\d+$/);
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
    .replaceAll('w14v510-', 'osf-fcs-2026-r1-')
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
  'reporting/field.mjs', 'reporting/normalize.mjs', 'reporting/scoreboard.mjs', 'reporting/statistics.mjs', 'runtime/engine.mjs',
]);
for (const file of await files(edge)) {
  const relative = path.relative(edge, file);
  if (!edgeChanges.has(relative)) continue;
  let contents = namespace(await readFile(file, 'utf8'));
  if (relative === 'index.ts') {
    contents = requiredReplace(contents, '^G\\d{4}$', `^${gamePattern}$`);
    contents = requiredReplace(contents, "isWorker=action==='tick';", "isWorker=action==='tick',isPublic=action==='public_board';");
    contents = requiredReplace(contents, 'if(!isWorker){\n  const token', 'if(!isWorker&&!isPublic){\n  const token');
    contents = requiredReplace(contents, "}else if(!/^[a-f0-9]{64}$/.test(req.headers.get('x-gamecast-worker')??''))", "}else if(isWorker&&!/^[a-f0-9]{64}$/.test(req.headers.get('x-gamecast-worker')??''))");
    contents = requiredReplace(contents, '}else{\n   const allowed=', '}else if(!isPublic){\n   const allowed=');
    contents = requiredReplace(contents, "if(action==='board'){", `if(isPublic){
   const games=source.games.map(g=>({id:g.id,away:g.away.name,home:g.home.name,awayRecord:g.away.record,homeRecord:g.home.record,homeSeed:g.homeSeed,network:g.network,kickoffZulu:g.kickoffZulu,lifecycle:g.lifecycle,activity:g.activity,score:[engine.total(g,0),engine.total(g,1)],clockSeconds:g.scoreboardSeconds,period:g.activePeriod}));
   return answer({sessionId:session,stateVersion:version,masterZulu:clock(),committedAt:source.committedAt,games});
  }
  if(action==='board'){`);
    contents = requiredReplace(contents, "home:g.home.name,network:g.network", "home:g.home.name,awayRecord:g.away.record,homeRecord:g.home.record,homeSeed:g.homeSeed,network:g.network");
    contents = requiredReplace(contents, "'W14_REQUEST'", "'OSF_FCS_R1_REQUEST'");
  }
  if (relative === 'runtime/engine.mjs') {
    contents = requiredReplace(contents, '"GC-W14-OT-RC1"', JSON.stringify(engineVersion));
    contents = requiredReplace(contents, '"W14-CHAIRMAN-RATINGS121"', JSON.stringify(slate.ratingsSource));
    contents = requiredReplace(contents, 'away: { name: s.away, record: "" }, home: { name: s.home, record: "" }', 'away: { name: s.away, record: s.awayRecord }, home: { name: s.home, record: s.homeRecord }');
  }
  if (relative === 'delivery/projection.mjs') {
    contents = requiredReplace(contents, "'REGULATION_ONLY','SCORE_INCLUDES_OVERTIME'", "'REGULATION_AND_OVERTIME','POSSESSION_TIME_REGULATION_ONLY'");
  }
  if (relative === 'reporting/normalize.mjs') {
    contents = `import {isOvertime,isOvertimeTimeout,overtimeSnap} from './overtime.mjs';\n${contents}`;
    contents = requiredReplace(contents, "if(!h.preSnap&&!h.adjudicated){", "if(!h.preSnap&&!h.adjudicated){\n   if(isOvertimeTimeout(h))continue;");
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
  }
  await writeFile(file, contents);
}
await cp(`${release}/overtime-reporting.mjs`, path.join(edge, 'reporting/overtime.mjs'));

const power = Object.fromEntries(teams.map(({name, overall, offense, defense}) => [name, {overall, offense, defense}]));
await writeFile(path.join(edge, 'runtime/power.mjs'), `export const POWER_SOURCE_VERSION = ${JSON.stringify(slate.ratingsSource)};\nexport const TEAM_POWER = ${JSON.stringify(power, null, 2)};\n`);

let sql = namespace(await readFile(`${source}/schema.sql`, 'utf8'));
sql = requiredReplace(sql, 'jsonb_array_length(p_games) <>57', 'jsonb_array_length(p_games) <>6');
await writeFile(path.join(output, 'schema.sql'), sql);

const engine = await import(pathToFileURL(path.join(edge, 'runtime/engine.mjs')).href);
const eastern = new Intl.DateTimeFormat('en-CA', {timeZone: slate.timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit'});
const games = slate.games.map(({id, kickoffET, network, away, home}) => {
  const kickoffZulu = new Date(`${slate.date}T${kickoffET}:00-05:00`).toISOString();
  const parts = Object.fromEntries(eastern.formatToParts(new Date(kickoffZulu)).map(({type, value}) => [type, value]));
  assert.equal(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`, `${slate.date}T${kickoffET}`);
  return engine.initialGame({
    id, sessionId: session, date: slate.date, kickoffET, kickoffZulu, network,
    canonicalWeek: slate.round, competition: slate.competition, venueDesignation: 'HOME', neutral: false,
    away: away.name, awayCode: away.id, awayRecord: away.record,
    home: home.name, homeCode: home.id, homeRecord: home.record, homeSeed: home.seed,
  });
});
assert.ok(games.every(game => game.powerReady && game.lifecycle === 'UNLAUNCHED'));
await writeFile(path.join(output, 'genesis.json'), `${JSON.stringify({session, schema, slug, route, engineVersion, games}, null, 2)}\n`, {mode: 0o600});

const staticSource = 'public/v5.1.0';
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
    contents = requiredReplace(contents, "const name=t=>s?teamName(s,t):g[t===0?'away':'home']??'Team unavailable';", "const name=t=>{const team=s?teamName(s,t):g[t===0?'away':'home']??'Team unavailable';return t===1&&g.homeSeed?`(${g.homeSeed}) ${team}`:team;};");
    contents = requiredReplace(contents, "?.record??'Record unavailable'", "?.record??g[t?'homeRecord':'awayRecord']??'Record unavailable'");
    contents = requiredReplace(contents, "if(!d)return state.errors.get(g.id)??g.activity??g.lifecycle??'LOADING';", "if(!d){if(publicView&&g.lifecycle==='ACTIVE'&&g.activity==='LIVE')return `${period(g.period)} ${clock(g.clockSeconds)}`;return state.errors.get(g.id)??(g.lifecycle==='FINAL_PENDING'?'FINAL · NOT ACCEPTED':g.activity)??g.lifecycle??'LOADING';}");
    contents = requiredReplace(contents, "${denied?'<span class=\"stats-unavailable\"", "${publicView?'':denied?'<span class=\"stats-unavailable\"");
    contents = requiredReplace(contents, "if(state.mode==='live'&&(!state.token", "if(!publicView&&state.mode==='live'&&(!state.token");
    contents = requiredReplace(contents, "request('board',{signal:controller.signal})", "request(publicView?'public_board':'board',{signal:controller.signal})");
    contents = requiredReplace(contents, 'state.games=board.games;state.masterZulu=board.masterZulu;', 'state.games=board.games;state.masterZulu=board.masterZulu;state.boardCommittedAt=board.committedAt;');
    contents = requiredReplace(contents, "sourceTimes.at(-1)??'Unavailable'", "sourceTimes.at(-1)??state.boardCommittedAt??'Unavailable'");
    contents = requiredReplace(contents, "state.connection='Sign in to OSF-FCS Round 1';\n$('#settings').hidden=false;render();", "state.connection=publicView?'Connecting to scoreboard':'Sign in to OSF-FCS Round 1';\n$('#settings').hidden=publicView;\n$('#settings-toggle').hidden=publicView;\nrender();\nif(publicView)queueMicrotask(refresh);");
    contents = requiredReplace(contents, 'state.token&&!document.hidden', '(publicView||state.token)&&!document.hidden');
    contents = requiredReplace(contents, "headers:{Authorization:'Bearer '+state.token,", "headers:{...(publicView?{}:{Authorization:'Bearer '+state.token}),");
    contents = requiredReplace(contents, "document.title=id?", "document.title=publicView?'Synthcast Scoreboard | 5.0.8.1C OSF-FCS Round 1':id?");
  }
  if (name === 'index.html') {
    await writeFile(path.join(ui, 'scoreboard.html'), contents.replace('<body>', '<body data-public-scoreboard>').replace('>StatsCenter</a>', '>Scoreboard</a>').replace('<h2>StatsCenter</h2>', '<h2>Live Scoreboard</h2>'));
  }
  await writeFile(path.join(ui, name), contents);
}

console.log(`Built ${slate.version} OSF-FCS Round 1 with ${games.length} games and ${teams.length} rated teams.`);
