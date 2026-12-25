import test from 'node:test';
import assert from 'node:assert/strict';
import inputs from '../../inputs.json' with {type:'json'};
import {initializeBoard,DATA_VERSION} from '../../backend/src/board.mjs';
import {composeDisplayBoard,publicGame,ACTIVE_GAME_IDS,LEGACY_GAME_IDS,SecurityError,sha256} from '../../backend/security/security-core.mjs';
import {DatabaseStore,validateCommit} from '../../backend/src/database-store.mjs';
import {createEngineOperations} from '../../backend/src/engine-operations.mjs';
import {createReleaseRuntime} from '../../backend/src/release-runtime.mjs';
import * as engine from '../../../v5.0.9/backend/runtime/engine.mjs';

const newIds=['BG0029','BG0030'];
const slug='bg509-2026121600000001';
const owner='00000000-0000-4000-8000-000000000001';
const time='2026-12-15T00:00:00.000Z';
const fresh=()=>initializeBoard();
const record=state=>({sessionId:'qa-session',publicSlug:slug,ownerUserId:owner,weekKey:'2026-27-BG',engineVersion:'GC-5.0.9.BG',dataVersion:DATA_VERSION,stateVersion:1,state,finals:[],lastAdvancedAt:time});
const ev=[{type:'V508_QA_TEST',gameId:null,payload:{}}];

test('30 canonical fixtures, 60 teams, original 121 R5 ratings; new games unlaunched',()=>{
  const games=fresh();
  assert.equal(games.length,30);
  assert.deepEqual(games.map(g=>g.id),ACTIVE_GAME_IDS);
  assert.equal(new Set(inputs.games.flatMap(g=>[g.away,g.home])).size,60);
  assert.equal(Object.keys(inputs.ratings).length,121);
  assert.equal(DATA_VERSION,'OSF-BG-R5-W15');
  const newGames=games.slice(28);
  assert.deepEqual(newGames.map(g=>g.id),newIds);
  for(const g of newGames){
    assert(g.neutral&&g.powerReady&&!g.qaOnly&&!g.auto&&!g.onAir);
    assert.equal(g.lifecycle,'UNLAUNCHED');
    assert.equal(g.activity,'UPCOMING');
    assert.equal(g.deadman.status,'UNARMED');
    assert.equal(g.quarterLengthSeconds,600);
    assert.equal(g.glSeconds,0);
    assert.equal(g.launchedAt,null);
    assert.equal(g.completedAt,null);
    assert.equal(g.powerSourceVersion,DATA_VERSION);
    for(const side of ['away','home']){
      const r=inputs.ratings[g[side].name];
      assert.deepEqual(g[side+'Power'],{overall:r.TEAM,offense:r.OFF,defense:r.DEF});
    }
  }
});
test('existing game positions untouched; display places both additions chronologically',()=>{
  const games=fresh(),display=composeDisplayBoard([],games);
  assert.deepEqual(games.map(g=>g.id),ACTIVE_GAME_IDS);
  for(let i=1;i<display.length;i++)assert(Date.parse(display[i-1].kickoffZulu)<=Date.parse(display[i].kickoffZulu));
  assert.deepEqual(display.filter(g=>!newIds.includes(g.id)).map(g=>g.id),LEGACY_GAME_IDS);
  assert.deepEqual(display.find(g=>g.id==='BG0029'),games[28]);
  assert.deepEqual(display.find(g=>g.id==='BG0030'),games[29]);
  assert.deepEqual(composeDisplayBoard([],games.slice(0,28)).map(g=>g.id),LEGACY_GAME_IDS);
});
test('strict identity/count validation rejects missing, duplicates, wrong order, foreign ID',()=>{
  const games=fresh();
  assert.throws(()=>composeDisplayBoard([],games.slice(0,29)),SecurityError);
  const dup=structuredClone(games);dup[29].id=dup[28].id;
  assert.throws(()=>composeDisplayBoard([],dup),SecurityError);
  const wrong=structuredClone(games);wrong[29].kickoffOrder=29;
  assert.throws(()=>composeDisplayBoard([],wrong),SecurityError);
  const foreign=structuredClone(games);foreign[29].id='BG9999';
  assert.throws(()=>composeDisplayBoard([],foreign),SecurityError);
});
test('normal commit cannot shrink or expand session; legacy and current accepted independently',()=>{
  const all=fresh(),old=record(all.slice(0,28)),next=record(all);
  validateCommit(old,structuredClone(old),ev);
  validateCommit(next,structuredClone(next),ev);
  assert.throws(()=>validateCommit(old,next,ev),SecurityError);
  assert.throws(()=>validateCommit(next,old,ev),SecurityError);
  const swap=structuredClone(next);[swap.state[28],swap.state[29]]=[swap.state[29],swap.state[28]];
  assert.throws(()=>validateCommit(next,swap,ev),SecurityError);
});
test('historical 28-game replay preserved, publicly protected engine state remains private',()=>{
  const old=fresh().slice(0,28),db=new DatabaseStore({rpc:async()=>[],clock:()=>time});
  const replay=db.response({response:{public_slug:slug,engine_version:'GC-5.0.9.BG',week_key:'2026-27-BG',state_version:1,state:old},replayed:true},[],true);
  assert.equal(replay.state.length,28);
  assert(replay.replayed);
  for(const game of replay.state){assert.equal(game.seedHex,undefined);assert.equal(game.rngState,undefined);}
  for(const game of fresh().map(publicGame)){assert.equal(game.seedHex,undefined);assert.equal(game.awayPower,undefined);}
});
function fakeTransport(start){
  let row={session_id:'qa-session',public_slug:slug,owner_user_id:owner,week_key:'2026-27-BG',engine_version:'GC-5.0.9.BG',data_version:DATA_VERSION,state_version:1,state:structuredClone(start),last_advanced_at:time};
  const receipts=new Map();
  const rpc=async(name,a)=>{
    if(name==='read_session')return [structuredClone(row)];
    if(name==='read_final_snapshots')return [];
    if(name==='read_request')return receipts.has(a.p_idempotency_key)?[receipts.get(a.p_idempotency_key)]:[];
    if(name==='commit_state'){
      assert.equal(a.p_expected_version,row.state_version);
      assert.equal(a.p_state.length,row.state.length);
      const before=structuredClone(row.state);
      row={...row,state:structuredClone(a.p_state),state_version:row.state_version+1,last_advanced_at:a.p_stamp};
      assert.equal(row.state.length,before.length);
      const response={public_slug:slug,week_key:row.week_key,engine_version:row.engine_version,state_version:row.state_version,state:structuredClone(row.state)};
      const receipt={response,replayed:false};receipts.set(a.p_idempotency_key,receipt);return [receipt];
    }
    throw Error('Unexpected QA RPC '+name);
  };
  return {rpc,authenticate:async()=>({id:owner}),authorize:async()=>({userId:owner,role:'CHAIRMAN',active:true}),get:()=>row};
}
test('public and Chairman handlers agree on all 30 games; version and legacy 28 transition hold',async()=>{
  for(const count of [28,30]){
    const trans=fakeTransport(fresh().slice(0,count));
    const runtime=createReleaseRuntime({transport:trans,allowedOrigins:['https://qa.example'],schedulerSecret:'qa-only-test-secret',clock:()=>time});
    const head={origin:'https://qa.example'};
    const url='https://qa.example/?api=read&session='+slug;
    const p=await runtime.publicHandler(new Request(url,{headers:head}));
    const c=await runtime.chairmanHandler(new Request(url,{headers:{...head,authorization:'Bearer qa-only-test-token'},method:'POST'}));
    assert.equal(p.status,200);assert.equal(c.status,200);
    const pb=await p.json(),cb=await c.json();
    assert.equal(pb.active_game_count,count);assert.equal(cb.active_game_count,count);
    assert.equal(pb.governance.power_ready,count);assert.equal(cb.governance.power_ready,count);
    assert.deepEqual(pb.state.map(g=>g.id),cb.state.map(g=>g.id));
    assert(pb.state.every(g=>!('seedHex' in g)&&!('control_token' in g)));
    assert(cb.state.every(g=>typeof g.control_token==='string'&&!('seedHex' in g)));
    const health=await runtime.publicHandler(new Request('https://qa.example/?api=health',{headers:head}));
    assert.equal((await health.json()).canonical_games,30);
  }
});
test('fictional local QA control cycle: launch/start auto/stop reaches only selected new slot',async()=>{
  const all=fresh(),trans=fakeTransport(all),runtime=createReleaseRuntime({transport:trans,allowedOrigins:['https://qa.example'],schedulerSecret:'qa-only-test-secret',clock:()=>time});
  const url='https://qa.example/?api=command&session='+slug;
  for(const [index,command] of ['launch','auto','auto'].entries()){
    const r=await runtime.chairmanHandler(new Request(url,{method:'POST',headers:{origin:'https://qa.example',authorization:'Bearer qa-only-test-token','idempotency-key':'qa-test-command-id-'+index},body:JSON.stringify({id:'BG0029',command,expected_version:trans.get().state_version,payload:{}})}));
    assert.equal(r.status,201);
  }
  assert.equal(trans.get().state[28].lifecycle,'ACTIVE');
  assert.equal(trans.get().state[28].auto,false);
  assert.equal(trans.get().state[29].lifecycle,'UNLAUNCHED');
  assert.deepEqual(trans.get().state.slice(0,28),all.slice(0,28));
});
test('full-slate Dead-Man administrative selection supports 30 and rejects 31; no launch',async()=>{
  const draft=record(fresh()),ops=createEngineOperations({engine,clock:()=>time});
  const r=await ops.executeCommand(draft,{command:'deadman_batch',payload:{operation:'arm',ids:ACTIVE_GAME_IDS,config:{basis:'KICKOFF'}}});
  assert.equal(r.events.length,30);assert(draft.state.every(g=>g.lifecycle==='UNLAUNCHED'&&g.deadman.status==='ARMED'));
  await assert.rejects(()=>ops.executeCommand(draft,{command:'deadman_batch',payload:{operation:'arm',ids:[...ACTIVE_GAME_IDS,'BG0031'],config:{basis:'KICKOFF'}}}),SecurityError);
  const disarm=await ops.executeCommand(draft,{command:'deadman_batch',payload:{operation:'disarm',ids:ACTIVE_GAME_IDS}});
  assert.equal(disarm.events.length,30);assert(draft.state.every(g=>g.lifecycle==='UNLAUNCHED'&&g.deadman.status==='DISARMED'));
});
test('scheduler reports true active count without starting unarmed games',async()=>{
  for(const count of [28,30]){
    const draft=record(fresh().slice(0,count)),ops=createEngineOperations({engine,clock:()=>time});
    const result=await ops.advance(draft,{seconds:0});
    assert.equal(result.events[0].payload.activeGames,count);
    assert(draft.state.every(g=>g.lifecycle==='UNLAUNCHED'&&g.launchedAt===null));
  }
});
