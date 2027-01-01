import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import * as E from '../../../v5.0.9/backend/runtime/engine.mjs';
import {projectNcgDraft} from '../src/clock-and-frame-driver.mjs';
import {projectPlayReconstruction,RECONSTRUCTION_VERSION} from '../src/play-reconstruction.mjs';
import {reconstructionView} from '../src/reconstruction-view.mjs';
import {fieldChart} from '../src/field-chart.mjs';
import {playEvidence} from '../src/play-evidence.mjs';
import fixtures from '../design/reconstruction-fixture.mjs';
const tests=[],population=[],timings=[];
function test(name,fn){try{tests.push({name,status:'PASS',detail:fn()});}catch(e){tests.push({name,status:'FAIL',detail:e.stack});}}
const omit=new Set(['masterZulu','createdRunAt','completedAt','launchedAt','archivedAt','speed']);
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!omit.has(k)).map(k=>[k,norm(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(norm(v))).digest('hex');
function game(seed=22,q=600,a=85,b=85){const g=E.initialGame({id:'QA-NCG-RECON',away:'QA Away',home:'QA Home',gameType:'PLAYOFF',neutral:true});g.seedHex=seed.toString(16).padStart(32,'0');g.rngState=E.seedWords(g.seedHex,g.id);g.awayPower={overall:a,offense:a,defense:a};g.homePower={overall:b,offense:b,defense:b};g.powerReady=true;g.qaOnly=true;g.lifecycle='ACTIVE';g.activity='LIVE';g.auto=true;g.quarterLengthSeconds=q;g.scoreboardSeconds=q;E.ensureOpeningToss(g);return g;}
function envelope(g,f,seq=1,rev=seq,sessionId='qa-reconstruction'){return {releaseId:'5.0.9_NCG',sessionId,gameId:g.id,runId:g.runId,frameSequence:seq,sourceRevision:rev,committed:true,frame:f};}
function sample({team=0,category='RUN',yards=8,bounds='in bounds',spot=30,period='4',clock=402,sourceHistoryIndex=0}={}){
 const desc=category==='RUN'?'Run for '+yards+' yards '+bounds:'Pass complete for '+yards+' yards '+bounds,score=[14,14];
 const raw={preSnap:{fieldPos:spot,down:2,distance:7},adjudicated:{fieldPos:spot+yards,possession:team,down:1,distance:10,points:0},desc,yards,team,period,clock,gl:100,score};
 const frame={kind:'PLAY',sourceGl:100,sourceHistoryIndex,evidence:playEvidence(raw,score)};
 return envelope({id:'QA',runId:'RUN-1'},frame);
}
function check(p,e){
 const c=p.confirmed,a=p.annotation,base=fieldChart(e);
 assert.equal(p.version,RECONSTRUCTION_VERSION);
 for(const k of Object.keys(base.confirmed))assert.deepEqual(c[k],base.confirmed[k]);
 for(const k of ['formation','direction','airYards','catchSpot','finishMechanism'])assert.equal(c[k],null);
 const live=reconstructionView(p,'LIVE'),analysis=reconstructionView(p,'ANALYSIS');
 assert.deepEqual(live.confirmed,analysis.confirmed);assert.equal(a.alternatives.length,base.possibilities.length);
 if(!a.alternatives.length){assert.equal(a.selected,null);assert.equal(a.status,'CONFIRMED_ONLY');assert.equal(live.paths.length,0);assert.equal(analysis.paths.length,0);return;}
 assert.equal(a.status,'ILLUSTRATIVE');assert.equal(live.paths.length,1);
 assert.equal(analysis.paths.length,a.alternatives.length*(c.bounds==='OUT_OF_BOUNDS'?2:1));
 assert.equal(analysis.paths.filter(x=>x.selected).length,1);assert.deepEqual(analysis.paths.find(x=>x.selected),live.paths[0]);
 assert.equal(a.selected.classification,'ILLUSTRATIVE_NOT_OBSERVED');
 for(const [i,alt] of a.alternatives.entries()){
  for(const k of Object.keys(base.possibilities[i]))assert.deepEqual(alt[k],base.possibilities[i][k]);
  for(const v of alt.variants){const g=v.geometry;assert.equal(g.start.x,c.preX);assert.equal(g.end.x,c.endX);
   for(const point of [g.start,g.control,g.end]){assert(point.x>=0&&point.x<=100&&point.y>=0&&point.y<=1);}
   if(c.bounds==='IN_BOUNDS'){assert.equal(v.finishSide,null);assert(g.end.y>0&&g.end.y<1);}
   else{assert(['LEFT_SIDELINE','RIGHT_SIDELINE'].includes(v.finishSide));assert.equal(g.end.y,v.finishSide==='LEFT_SIDELINE'?(c.team===0?0:1):(c.team===0?1:0));}
  }
 }
}
test('four requested run/pass and bounds combinations, exact families and variants',()=>{
 const cases=[['RUN','in bounds',3,3],['RUN','out of bounds',3,6],['COMPLETE','in bounds',6,6],['COMPLETE','out of bounds',6,12]];
 for(const [category,bounds,n,v] of cases){const env=sample({category,bounds,yards:category==='RUN'?8:23});const p=projectPlayReconstruction(env);check(p,env.frame.evidence);assert.equal(p.annotation.alternatives.length,n);assert.equal(reconstructionView(p,'ANALYSIS').paths.length,v);}
 return {groups:4,families:[3,3,6,6],variants:[3,6,6,12]};
});
test('same identity, same annotation across retries, transport revisions, refresh, mode and serialization',()=>{
 const env=sample({category:'COMPLETE',yards:23,bounds:'out of bounds'}),before=JSON.stringify(env),p=projectPlayReconstruction(env);
 const replay=projectPlayReconstruction(JSON.parse(before));assert.deepEqual(replay,p);
 const delivery=projectPlayReconstruction({...env,sourceRevision:900,frameSequence:200});
 assert.deepEqual(delivery.annotation,p.annotation);assert.equal(delivery.source.annotationId,p.source.annotationId);assert.equal(delivery.source.evidenceDigest,p.source.evidenceDigest);
 for(let i=0;i<30;i++){reconstructionView(p,i%2?'LIVE':'ANALYSIS');assert.deepEqual(projectPlayReconstruction(env).annotation,p.annotation);}
 assert.equal(JSON.stringify(env),before);
});
test('selection is independent of Math.random, gameplay seed, pending play, runtime timestamp, speed, viewer',()=>{
 const env=sample(),control=projectPlayReconstruction(env);const old=Math.random;Math.random=()=>{throw Error('RNG forbidden')};
 try{const decorated={...env,seedHex:'PRIVATE',rngState:[123],speed:50,viewer:'OTHER',masterZulu:'changed',frame:{...env.frame,pendingPlay:'PRIVATE',evidence:{...env.frame.evidence,seedHex:'PRIVATE'}}};
 const p=projectPlayReconstruction(decorated);assert.deepEqual(p,control);assert(!JSON.stringify(p).includes('PRIVATE'));}finally{Math.random=old;}
});
test('event identity changes stable annotation ID; conflicting confirmed evidence changes evidence digest',()=>{
 const env=sample(),p=projectPlayReconstruction(env);
 for(const change of [{runId:'other'},{gameId:'other'},{sessionId:'other'},{frame:{...env.frame,sourceHistoryIndex:1}}])assert.notEqual(projectPlayReconstruction({...env,...change}).source.annotationId,p.source.annotationId);
 const diff=sample({yards:9});const q=projectPlayReconstruction(diff);assert.equal(q.source.annotationId,p.source.annotationId);assert.notEqual(q.source.evidenceDigest,p.source.evidenceDigest);
});
test('invalid/missing/uncommitted envelope and malformed evidence rejected, invalid UI projection fails closed',()=>{
 const env=sample();
 for(const v of [{...env,committed:false},{...env,releaseId:'WRONG'},{...env,runId:''},{...env,sourceRevision:0},{...env,frame:{...env.frame,kind:'BREAK_RECOVERY'}},{...env,frame:{...env.frame,sourceHistoryIndex:-1}},{...env,frame:{...env.frame,sourceGl:99}},{...env,frame:{...env.frame,evidence:{...env.frame.evidence,endpoint:90}}},{...env,frame:{...env.frame,evidence:{...env.frame.evidence,bounds:'GUESS'}}},{...env,frame:{...env.frame,evidence:{...env.frame.evidence,scoreAfter:[99,99]}}}])assert.throws(()=>projectPlayReconstruction(v),/BLOCKED_RECONSTRUCTION/);
 const p=projectPlayReconstruction(env);assert.throws(()=>reconstructionView(p,'OTHER'),/BLOCKED/);const bad=structuredClone(p);bad.annotation.selected.variantId='WRONG';assert.throws(()=>reconstructionView(bad,'LIVE'),/BLOCKED/);
});
test('fixed field orientation, mirrored offense-relative sideline, negative gain and goal-line clip',()=>{
 const a=sample({team:0,bounds:'out of bounds'}),h=sample({team:1,bounds:'out of bounds'});const ap=projectPlayReconstruction(a),hp=projectPlayReconstruction(h);
 assert.equal(ap.confirmed.preX,30);assert.equal(ap.confirmed.endX,38);assert.equal(hp.confirmed.preX,70);assert.equal(hp.confirmed.endX,62);check(ap,a.frame.evidence);check(hp,h.frame.evidence);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){const g=ap.annotation.alternatives[i].variants[j].geometry,b=hp.annotation.alternatives[i].variants[j].geometry;assert(Math.abs(g.end.x+b.end.x-100)<1e-9);assert.equal(g.end.y+b.end.y,1);}
 const neg=sample({yards:-4});const n=projectPlayReconstruction(neg);assert.equal(n.confirmed.endX,26);assert.equal(n.confirmed.creditedYards,-4);check(n,neg.frame.evidence);
 const td=fixtures.find(x=>x.label.includes('goal-line score')).projection;assert.equal(td.confirmed.creditedYards,4);assert.equal(td.confirmed.rawYards,8);assert.equal(td.confirmed.endX,100);assert.equal(td.confirmed.postOwnSpot,25);assert.equal(td.confirmed.scoreAfter[0],21);
});
test('confirmed-only unsupported situations; actual fixture list includes all 12 and no invented route',()=>{
 assert.equal(fixtures.length,12);
 for(const f of fixtures){const p=f.projection;assert.equal(reconstructionView(p,'LIVE').paths.length,p.annotation.selected?1:0);assert.equal(p.confirmed.formation,null);}
 for(const label of ['Run 0 | no gain','Incomplete pass','Sack −7','Interception','Field goal | good','OT two-point try']){const p=fixtures.find(x=>x.label===label).projection;assert.equal(p.annotation.status,'CONFIRMED_ONLY');assert.equal(p.annotation.selected,null);assert.equal(reconstructionView(p,'ANALYSIS').paths.length,0);}
});
test('hash choice covers all supported run and pass families without claiming statistical probabilities',()=>{
 const count={run:new Set(),pass:new Set(),sides:new Set()};
 for(let i=0;i<200;i++)for(const k of ['RUN','COMPLETE']){const p=projectPlayReconstruction(sample({category:k,yards:k==='RUN'?8:23,bounds:'out of bounds',sourceHistoryIndex:i}));count[k==='RUN'?'run':'pass'].add(p.annotation.selected.familyId);count.sides.add(p.annotation.selected.finishSide);}
 assert.equal(count.run.size,3);assert.equal(count.pass.size,6);assert.equal(count.sides.size,2);return {run:3,pass:6,possibleSides:2};
});
test('104 paired complete seeded games; every resolved play projected; exact football history and RNG preserved',()=>{
 for(const q of [600,900])for(const [a,b] of [[85,85],[93,83],[83,93]])for(let seed=1;seed<=16;seed++)run(q,a,b,seed,false);
 for(const q of [600,900])for(let seed=1;seed<=4;seed++)run(q,85,85,seed,true);
 return {games:population.length,matched:population.filter(x=>x.match).length,ot:population.filter(x=>x.ot).length,forcedOT:population.filter(x=>x.forcedOT).length,plays:population.reduce((s,x)=>s+x.plays,0),illustrated:population.reduce((s,x)=>s+x.illustrated,0),confirmedOnly:population.reduce((s,x)=>s+x.confirmedOnly,0)};
 function run(q,a,b,seed,forcedOT){
  const g=game(seed,q,a,b);g.speed=50;if(forcedOT){g.quarter=4;g.activePeriod='4';E.finishPeriod(g);}
  const before=hash(g),stock=E.project([g],1000)[0],r=projectNcgDraft(g,1000),frozen=hash(r.draft);
  assert.equal(hash(stock),frozen);assert.equal(r.draft.lifecycle,'FINAL_PENDING');assert.equal(hash(g),before);
  let plays=0,illustrated=0;
  for(const [i,f] of r.frames.entries())if(f.kind==='PLAY'){
   const env=envelope(g,f,i+1,i+1,'qa-'+[q,a,b,seed,forcedOT].join('-')),start=performance.now(),p=projectPlayReconstruction(env);timings.push(performance.now()-start);check(p,f.evidence);plays++;illustrated+=Number(p.annotation.selected!==null);
  }
  assert.equal(plays,r.draft.history.filter(h=>h.preSnap&&h.adjudicated).length);assert.equal(hash(r.draft),frozen);
  population.push({q,a,b,seed,forcedOT,ot:!!stock.overtime,match:true,plays,illustrated,confirmedOnly:plays-illustrated});
 }
});
test('identical projections at five speeds and arbitrary chunks in one representative game',()=>{
 const g=game(),base=projectNcgDraft(g,21600);
 const serialize=(current,frames)=>frames.filter(f=>f.kind==='PLAY').map((f,i)=>projectPlayReconstruction(envelope(current,f,i+1)));
 const p=serialize(g,base.frames),h=hash(base.draft);
 for(const speed of [1,4,10,20,50]){const x=structuredClone(g);x.speed=speed;const r=projectNcgDraft(x,21600);assert.equal(hash(r.draft),h);assert.deepEqual(serialize(x,r.frames),p);}
 let current=structuredClone(g),frames=[],i=0;const chunks=[17,3,41,1,67,19,5];
 while(!E.FINALISH.has(current.lifecycle)&&i<2000){const r=projectNcgDraft(current,chunks[i%chunks.length]);current=r.draft;frames.push(...r.frames);i++;}
 assert.equal(hash(current),h);assert.deepEqual(serialize(g,frames),p);return {speeds:5,chunkCalls:i,plays:p.length};
});
const sorted=[...timings].sort((a,b)=>a-b),report={baseline:'583c2b5995ef9bba451bc0d483ac3b38cb192ee3',version:RECONSTRUCTION_VERSION,scope:'Local QA; no live API, DB or browser rendering. Projection-only timing not production latency.',passed:tests.filter(x=>x.status==='PASS').length,failed:tests.filter(x=>x.status==='FAIL').length,tests,population,localProjectionTimingMs:sorted.length?{samples:sorted.length,p95:sorted[Math.ceil(sorted.length*.95)-1],mean:sorted.reduce((a,b)=>a+b,0)/sorted.length}:null};
console.log(JSON.stringify(report,null,2));if(report.failed)process.exitCode=1;
