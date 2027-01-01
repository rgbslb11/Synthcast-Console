import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as E from '../../../v5.0.9/backend/runtime/engine.mjs';
const omit=new Set(['masterZulu','createdRunAt','completedAt','launchedAt','archivedAt']);
const football=v=>Array.isArray(v)?v.map(football):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!omit.has(k)).map(k=>[k,football(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(football(v))).digest('hex');
function fixture(seed,q,a,b){
 const g=E.initialGame({id:'QA-NCG-FEASIBILITY',away:'QA Away',home:'QA Home',awayCode:'QA-A',homeCode:'QA-H',neutral:true,gameType:'PLAYOFF'});
 g.seedHex=seed.toString(16).padStart(32,'0');g.rngState=E.seedWords(g.seedHex,g.id);
 g.awayPower={overall:a,offense:a,defense:a};g.homePower={overall:b,offense:b,defense:b};g.powerReady=true;g.qaOnly=true;
 g.lifecycle='ACTIVE';g.activity='LIVE';g.quarterLengthSeconds=q;g.scoreboardSeconds=q;g.auto=true;E.ensureOpeningToss(g);
 return g;
}
const results=[];
for(const q of [600,900])for(const [i,[a,b]] of [[85,85],[93,83],[83,93]].entries())for(const seed of [1,5,22,99]){
 const g=fixture(seed,q,a,b),bulk=structuredClone(g),step=structuredClone(g);
 E.advanceGame(bulk,40000);
 let captured=0,steps=0,maxResolvedPerStep=0,ot=false;
 while(!E.FINALISH.has(step.lifecycle)&&steps<40000){const prior=step.history.length;E.advanceGame(step,1);steps++;const delta=step.history.slice(prior).filter(h=>h.preSnap&&h.adjudicated);captured+=delta.length;maxResolvedPerStep=Math.max(maxResolvedPerStep,delta.length);ot ||= delta.some(h=>String(h.period).includes('OT'));}
 const match=hash(bulk)===hash(step),expected=bulk.history.filter(h=>h.preSnap&&h.adjudicated).length;
 results.push({q,a,b,seed,match,expected,captured,maxResolvedPerStep,ot,final:step.lifecycle,steps});
}
for(const q of [600,900]){
 const g=fixture(22,q,85,85);g.quarter=4;g.activePeriod='4';g.scoreboardSeconds=0;E.finishPeriod(g);
 const bulk=structuredClone(g),step=structuredClone(g);E.advanceGame(bulk,40000);
 let captured=0,steps=0,maxResolvedPerStep=0;
 while(!E.FINALISH.has(step.lifecycle)&&steps<40000){const i=step.history.length;E.advanceGame(step,1);steps++;const delta=step.history.slice(i).filter(h=>h.preSnap&&h.adjudicated);captured+=delta.length;maxResolvedPerStep=Math.max(maxResolvedPerStep,delta.length);}
 results.push({q,forcedOT:true,match:hash(bulk)===hash(step),expected:bulk.history.filter(h=>h.preSnap&&h.adjudicated).length,captured,maxResolvedPerStep,ot:true,final:step.lifecycle,steps});
}
const out={fixtures:results.length,exactFootballStateMatches:results.filter(r=>r.match).length,exactCaptureCounts:results.filter(r=>r.expected===r.captured).length,maxResolvedPerStep:Math.max(...results.map(r=>r.maxResolvedPerStep)),overtimeFixtures:results.filter(r=>r.ot).length,results};
console.log(JSON.stringify(out,null,2));
if(results.some(r=>!r.match||r.expected!==r.captured||r.maxResolvedPerStep>1||r.final!=='FINAL_PENDING'))process.exitCode=1;
