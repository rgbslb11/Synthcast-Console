import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initializeBoard} from '../../backend/src/board.mjs';
import {composeDisplayBoard,publicGame} from '../../backend/security/security-core.mjs';
const sourceRoot=new URL('../../../../public/bowls-bg/',import.meta.url);
const script=name=>fs.readFileSync(new URL(name,sourceRoot),'utf8');
const slug='bg509-2026121600000001';
const make=count=>({state:composeDisplayBoard([],initializeBoard().slice(0,count)).map(publicGame),active_game_count:count,state_version:1,public_slug:slug,engine_version:'GC-5.0.9.BG',week_key:'2026-27-BG'});
test('shared authenticated/public client API accepts canonical old and amended boards and rejects false counts/IDs',async()=>{
  let response=make(28);
  const win={addEventListener(){}},ctx=vm.createContext({window:win,location:{search:'?view=public'},URLSearchParams:URLSearchParams,
    document:{getElementById:()=>null},GAMECAST_V508_CONFIG:{publicApi:'https://qa.example'},fetch:async()=>new Response(JSON.stringify(response)),
    AbortSignal,crypto,structuredClone});
  vm.runInContext(script('auth-api.js'),ctx);
  const call=()=>ctx.gamecastApi('read',undefined,{slug,operator:false});
  assert.equal((await call()).state.length,28);
  response=make(30);assert.equal((await call()).state.length,30);
  response={...response,active_game_count:28};await assert.rejects(call,/Board count mismatch/);
  response={...make(30),state:make(30).state.slice(0,29)};await assert.rejects(call,/Board count mismatch/);
  response=make(30);response.state[0].id=response.state[1].id;await assert.rejects(call,/Board count mismatch/);
});
class Element {
  constructor(){this.children=[];this.dataset={};this.value='';this.hidden=false;this.textContent='';this.innerHTML='';this.className='';this.callbacks={};this.classList={toggle(){}};}
  addEventListener(name,cb){this.callbacks[name]=cb;}
  querySelectorAll(sel){return sel==='.game-card'?this.children.filter(x=>x.className.includes('game-card')):[];}
  querySelector(sel){if(sel==='.empty-state')return null;const m=sel.match(/data-game="([^"]+)"/);return m?this.children.find(x=>x.dataset.game===m[1])??null:null;}
  appendChild(el){if(el.parent)el.parent.children=el.parent.children.filter(x=>x!==el);el.parent=this;this.children.push(el);return el;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
}
test('condensed UI polling renders 30 canonical game cards, chronological order and team search in simulated DOM',async()=>{
  let response=make(28);
  const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};
  const timers=[],doc={getElementById:get,createElement:()=>new Element(),querySelector:()=>get('filter-control'),querySelectorAll:()=>[]};
  const ctx=vm.createContext({document:doc,location:{search:''},GAMECAST_V508_CONFIG:{publicApi:'https://qa.example'},URLSearchParams,AbortSignal,
    fetch:async()=>new Response(JSON.stringify(response)),CSS:{escape:x=>x},setInterval:cb=>timers.push(cb),Intl,console});
  vm.runInContext(script('list-filters.js'),ctx);
  vm.runInContext(script('ui1.4/scoreboard.js'),ctx);
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(get('scoreboard').children.length,28);
  response={...make(30),state_version:2};
  await timers[1]();
  assert.equal(get('scoreboard').children.length,30);
  assert.equal(get('boardHeadingText').textContent,'OSF BOWLS · 30 GAMES');
  const ids=get('scoreboard').children.map(c=>c.dataset.game);
  assert(ids.indexOf('BG0029')<ids.indexOf('BG0019'));
  assert(ids.indexOf('BG0030')<ids.indexOf('BG0027'));
  get('teamSearch').value=response.state.find(g=>g.id==='BG0030').away.name;get('teamSearch').callbacks.input();
  assert.deepEqual(get('scoreboard').children.map(c=>c.dataset.game),['BG0030']);
  get('teamSearch').value='';get('teamSearch').callbacks.input();
  assert.equal(get('scoreboard').children.length,30);
  response={...make(30),state_version:3,active_game_count:29};
  await timers[1]();
  assert.equal(get('scoreboard').children.length,30);
  assert.equal(get('syncText').textContent,'STALE');
});
