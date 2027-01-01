import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as E from '../../../v5.0.9/backend/runtime/engine.mjs';
import {projectNcgDraft,clockProjection} from '../src/clock-and-frame-driver.mjs';
import {playEvidence} from '../src/play-evidence.mjs';
import {initialStatus,applyCommittedFrame,teamStatusView,PARAMETERS} from '../src/team-status.mjs';
import {fieldChart} from '../src/field-chart.mjs';
import {broadcastTimingProjection} from '../src/broadcast-timing.mjs';
const tests=[];
function test(name,fn){try{tests.push({name,status:'PASS',detail:fn()});}catch(e){tests.push({name,status:'FAIL',detail:e.stack});}}
const omit=new Set(['masterZulu','createdRunAt','completedAt','launchedAt','archivedAt','speed']);
const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>!omit.has(k)).map(k=>[k,norm(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(norm(x))).digest('hex');
function fixture(seed=22,q=600,a=85,b=85){const g=E.initialGame({id:'QA-NCG-SLICE',away:'QA Away',home:'QA Home',gameType:'PLAYOFF',neutral:true});g.seedHex=seed.toString(16).padStart(32,'0');g.rngState=E.seedWords(g.seedHex,g.id);g.awayPower={overall:a,offense:a,defense:a};g.homePower={overall:b,offense:b,defense:b};g.powerReady=true;g.qaOnly=true;g.lifecycle='ACTIVE';g.activity='LIVE';g.auto=true;g.quarterLengthSeconds=q;g.scoreboardSeconds=q;E.ensureOpeningToss(g);return g;}
function initial(g,sticky=false){return initialStatus({sessionId:'qa-local',gameId:g.id,runId:g.runId,teams:[{id:'away',...g.awayPower},{id:'home',...g.homePower}],stickyCorrection:sticky});}
function apply(s,frame,rev=s.cursor+1){if(frame.kind==='PLAY'&&frame.sourceHistoryIndex===undefined)frame={...frame,sourceHistoryIndex:s.lastPlayHistoryIndex+1};return applyCommittedFrame(s,{sessionId:s.sessionId,gameId:s.gameId,runId:s.runId,committed:true,frameSequence:s.cursor+1,sourceRevision:rev,frame});}
const replay=(g,frames)=>frames.reduce((s,f)=>apply(s,f),initial(g));
function metrics(s){return teamStatusView(s,{launched:true}).teams;}
function sample({team=0,category='run',yards=8,bounds='in bounds',spot=25,down=1,distance=10,clock=402,period='4',score=[14,14]}={}){
 const desc=category==='run'?'Run for '+yards+' yards '+bounds:'Pass complete for '+yards+' yards '+bounds;
 return playEvidence({preSnap:{fieldPos:spot,down,distance},adjudicated:{possession:team,fieldPos:spot+yards,down:2,distance:2,points:0},desc,yards,team,clock,period,gl:100,score},score);
}
function checkMetricView(view){assert.equal(view.length,2);for(const t of view){for(const k of ['fatigue','strength','momentum','poise']){assert(t[k]);if(t[k].value!==null)assert(Number.isFinite(t[k].value)&&t[k].value>=0&&t[k].value<=100);}}if(view[0].momentum.status==='ESTIMATE')assert(Math.abs(view[0].momentum.value+view[1].momentum.value-100)<1e-9);}
test('clock: original defect, final-origin edit + cancel, cloned input preserved',()=>{const g=fixture();g.glSeconds=8000;E.finishGame(g,'QA');E.beginEdit(g,{});const bad=structuredClone(g);E.advanceGame(bad,30);E.cancelEdit(bad);assert.equal(bad.glSeconds,8030);const {draft,frames}=projectNcgDraft(g,30);assert.equal(draft.glSeconds,8000);assert.equal(g.glSeconds,8000);assert.equal(frames.length,0);assert.equal(clockProjection(draft).gameLengthStatus,'FINAL');E.cancelEdit(draft);assert.equal(draft.lifecycle,'FINAL_PENDING');assert.equal(draft.glSeconds,8000);return {stockGL:bad.glSeconds,ncgGL:draft.glSeconds};});
test('clock: final-origin commit and locked/READY/FINAL cancel GL unchanged',()=>{for(const state of E.FINALISH){const g=fixture();g.glSeconds=8000;E.finishGame(g,'QA');g.lifecycle=state;E.beginEdit(g,{confirmed:true});const {draft}=projectNcgDraft(g,30);const c=structuredClone(draft);E.cancelEdit(c);assert.equal(c.lifecycle,state);assert.equal(c.glSeconds,8000);E.commitEdit(draft,{},{});assert.equal(draft.lifecycle,'FINAL_PENDING');assert.equal(draft.glSeconds,8000);}});
test('clock: final edit persisted/recovered; malformed lineage and contaminated GL rejected',()=>{const g=fixture();g.glSeconds=8000;E.finishGame(g,'QA');E.beginEdit(g,{});const a=projectNcgDraft(JSON.parse(JSON.stringify(g)),10).draft;const b=projectNcgDraft(JSON.parse(JSON.stringify(a)),40).draft;assert.equal(b.glSeconds,8000);const bad=structuredClone(g);bad.glSeconds++;assert.throws(()=>projectNcgDraft(bad,1),/BLOCKED_FINAL_GL_CONFLICT/);delete bad.editResume;assert.throws(()=>projectNcgDraft(bad,1),/BLOCKED_EDIT_LINEAGE/);});
test('clock: active edit, pause and delay retain existing semantics',()=>{const g=fixture();E.beginEdit(g,{});const {draft,frames}=projectNcgDraft(g,30);assert.equal(draft.glSeconds,30);assert.equal(draft.scoreboardSeconds,600);assert.equal(frames.length,0);E.cancelEdit(draft);assert.equal(draft.glSeconds,30);for(const flag of ['operatorPaused','delayed']){let a=fixture();a[flag]=true;a.breakSeconds=210;a.speed=50;const r=projectNcgDraft(a,10);assert.equal(r.draft.glSeconds,10);assert.equal(r.draft.breakSeconds,210);assert.equal(r.frames.length,0);}});
test('clock: final state and unlaunched remain frozen; explicit reopened active progresses',()=>{let g=fixture();E.finishGame(g,'QA');const f=projectNcgDraft(g,30).draft;assert.equal(f.glSeconds,0);const a=fixture();a.lifecycle='UNLAUNCHED';assert.equal(projectNcgDraft(a,30).draft.glSeconds,0);/* reopen command policy outside scope; active checkpoint uses stock clock */const active=fixture();active.glSeconds=8000;assert.equal(projectNcgDraft(active,1).draft.glSeconds,8001);});
test('broadcast: sample window and active break, all five speeds',()=>{for(const speed of [1,4,10,20,50]){let g=fixture();g.quarter=4;g.activePeriod='4';g.scoreboardSeconds=402;g.tvBreaksTaken=['Q4-TV-1','Q4-TV-2'];g.breakSeconds=136;g.breakLabel='TV timeout';g.speed=speed;const b=broadcastTimingProjection(g);assert.equal(b.nextTvTimeout.slot,'Q4-TV-3');assert.equal(b.nextTvTimeout.secondsUntilWindow,72);assert.equal(b.tvReturnBreakCountdown.remainingSeconds,136);const r=projectNcgDraft(g,2);assert.equal(r.draft.glSeconds,2*speed);assert.equal(r.draft.breakSeconds,136-2*speed);assert.equal(r.draft.scoreboardSeconds,402);assert.equal(r.frames.length,2*speed);}});
test('broadcast: eligibility not commercial start, two-minute due, OT/halftime',()=>{let g=fixture();g.quarter=4;g.activePeriod='4';g.tvBreaksTaken=['Q4-TV-1','Q4-TV-2'];g.scoreboardSeconds=330;g.gameClockStatus='RUNNING';assert.equal(broadcastTimingProjection(g).nextTvTimeout.status,'ELIGIBLE_WAITING');assert.equal(broadcastTimingProjection(g).tvReturnBreakCountdown.status,'NO_ACTIVE_BREAK');g.scoreboardSeconds=120;assert.equal(broadcastTimingProjection(g).nextTvTimeout.status,'TWO_MINUTE_DUE');g.quarter=2;g.activePeriod='2';E.finishPeriod(g);assert.equal(broadcastTimingProjection(g).tvReturnBreakCountdown.remainingSeconds,1650);assert.equal(broadcastTimingProjection(g).nextTvTimeout.status,'NOT_APPLICABLE');let ot=fixture();ot.quarter=4;ot.activePeriod='4';E.finishPeriod(ot);assert.equal(clockProjection(ot).footballStatus,'UNTIMED');assert.equal(broadcastTimingProjection(ot).tvReturnBreakCountdown.remainingSeconds,180);});
test('status: pregame 2 teams x 4 indicators, locked ratings, launch baseline',()=>{let g=fixture(22,600,93,83),s=initial(g);const v=teamStatusView(s);assert.equal(v.teams.length,2);for(const t of v.teams){assert.equal(t.fatigue.status,'NOT_MEASURED');assert.equal(t.poise.value,null);assert.equal(t.momentum.value,50);assert.equal(t.strength.status,'LOCKED_SOURCE');}assert.equal(v.teams[0].strength.value,93);assert.equal(v.teams[1].strength.value,83);assert.equal(metrics(s)[0].fatigue.value,0);});
test('status: workload, bench and exact recovery half-life, no inferred ratings',()=>{const g=fixture(),s0=initial(g);let s=apply(s0,{kind:'PLAY',sourceGl:100,evidence:sample()});assert.equal(s.units[0].offense,1.06);assert(Math.abs(s.units[1].defense-1.36)<1e-12);assert.equal(s0.units[0].offense,0);const original=s.units[0].offense;for(let i=1;i<=600;i++)s=apply(s,{kind:'BREAK_RECOVERY',sourceGl:100+i,seconds:1,label:'HALFTIME'});assert(Math.abs(s.units[0].offense-original/2)<1e-10);});
test('status: pressure sample, shrinkage and no double-count, momentum complement',()=>{let g=fixture(),s=initial(g);for(let i=0;i<4;i++)s=apply(s,{kind:'PLAY',sourceGl:100,evidence:sample({down:3,distance:7,clock:100})});let v=metrics(s);assert.equal(v[0].poise.sample,4);assert.equal(v[0].poise.successful,4);assert.equal(v[0].poise.pressure.LATE.n,4);assert.equal(v[0].poise.pressure.CRITICAL.n,0);assert.equal(v[0].poise.value,75);assert.equal(v[1].poise.value,25);assert.equal(v[0].momentum.value,100);assert.equal(v[1].momentum.value,0);});
test('status: small sample, cursor/gap/duplicate/conflict/invalid frame guards, correction',()=>{let g=fixture(),s=initial(g);const frame={kind:'PLAY',sourceGl:100,sourceHistoryIndex:0,evidence:sample()},env={sessionId:s.sessionId,gameId:s.gameId,runId:s.runId,committed:true,frameSequence:1,sourceRevision:1,frame};s=applyCommittedFrame(s,env);assert.equal(metrics(s)[0].momentum.status,'INSUFFICIENT_DATA');assert.equal(applyCommittedFrame(s,env),s);assert.throws(()=>applyCommittedFrame(s,{...env,sourceRevision:2}),/conflicting duplicate/);assert.throws(()=>applyCommittedFrame(s,{...env,frameSequence:3}),/source gap/);assert.throws(()=>applyCommittedFrame(s,{...env,frameSequence:2}),/duplicate or non-monotone/);assert.throws(()=>applyCommittedFrame(s,{...env,runId:'bad',frameSequence:2}),/identity/);assert.throws(()=>applyCommittedFrame(s,{...env,committed:false,frameSequence:2}),/identity/);assert.throws(()=>apply(s,{kind:'PLAY',sourceGl:101,evidence:{}}),/invalid play/);assert.equal(teamStatusView(s,{launched:true,editing:true}).teams[0].fatigue.status,'BLOCKED');s=apply(s,{kind:'CORRECTION',sourceGl:100});assert.equal(metrics(s)[0].momentum.status,'BLOCKED');assert.equal(metrics(s)[0].strength.value,85);assert.equal(metrics(initial(g,true))[0].poise.status,'BLOCKED');});
test('field: run 8 in bounds, three illustrative lanes, no invented assignment',()=>{let f=fieldChart(sample());assert.equal(f.confirmed.creditedYards,8);assert.equal(f.confirmed.preX,25);assert.equal(f.confirmed.endX,33);assert.equal(f.confirmed.bounds,'IN_BOUNDS');assert.equal(f.confirmed.formation,null);assert.equal(f.confirmed.direction,null);assert.equal(f.possibilities.length,3);assert(f.possibilities.every(x=>x.classification==='SCHEMATIC_NOT_OBSERVED'));});
test('field: pass 23 yards, six possible route families, home reversed direction',()=>{const f=fieldChart(sample({category:'pass',yards:23,team:1,bounds:'out of bounds'}));assert.equal(f.confirmed.preX,75);assert.equal(f.confirmed.endX,52);assert.equal(f.confirmed.creditedYards,23);assert.equal(f.confirmed.airYards,null);assert.equal(f.confirmed.catchSpot,null);assert.equal(f.confirmed.bounds,'OUT_OF_BOUNDS');assert.equal(f.possibilities.length,6);assert.equal(new Set(f.possibilities.map(x=>x.depth+'/'+x.lane)).size,6);assert(f.possibilities.every(x=>x.possibleFinishSides.length===2));});
test('field: negative run, incomplete, unknown record fail closed',()=>{let f=fieldChart(sample({yards:-4}));assert.equal(f.confirmed.endX,21);assert.equal(f.confirmed.creditedYards,-4);let p={preSnap:{fieldPos:25,down:1,distance:10},adjudicated:{possession:0,fieldPos:25,points:0},desc:'Incomplete pass',yards:0,team:0,period:'1',clock:300,gl:100,score:[0,0]};f=fieldChart(playEvidence(p,[0,0]));assert.equal(f.confirmed.endX,25);assert.equal(f.possibilities.length,0);assert.throws(()=>playEvidence({...p,desc:'Something unknown'},[0,0]),/unrecognized/);});
test('broadcast: every regular commercial window in 10- and 15-minute mode, malformed slots blocked',()=>{
 const windows=[[.90,.70,.50,.30],[.90,.70,.45],[.90,.70,.50,.30],[.90,.72,.55,.37]];
 for(const q of [600,900])for(let quarter=1;quarter<=4;quarter++){
  const g=fixture(22,q);g.quarter=quarter;g.activePeriod=String(quarter);g.gameClockStatus='RUNNING';
  for(const [i,frac] of windows[quarter-1].entries()){
   const opens=Math.round(q*frac);g.scoreboardSeconds=opens+1;
   const a=broadcastTimingProjection(g).nextTvTimeout;assert.equal(a.slot,'Q'+quarter+'-TV-'+(i+1));assert.equal(a.secondsUntilWindow,1);
   g.scoreboardSeconds=opens;assert.equal(broadcastTimingProjection(g).nextTvTimeout.status,'ELIGIBLE_WAITING');
   g.tvBreaksTaken.push('Q'+quarter+'-TV-'+(i+1));
  }
 }
 const g=fixture();g.tvBreaksTaken=['Q2-TV-4'];assert.throws(()=>broadcastTimingProjection(g),/BLOCKED_TV_TIMING_STATE/);
});
test('status: saturation, separate strength, workload does not count kicks/tries',()=>{
 const g=fixture(),s0=initial(g);let s=s0;
 for(let i=0;i<150;i++)s=apply(s,{kind:'PLAY',sourceGl:100,evidence:sample({yards:30,spot:25})});
 assert.equal(s.units[0].offense,100);assert.equal(s.units[1].defense,100);assert.equal(s.units[0].defense,0);
 assert.equal(metrics(s)[0].strength.value,85);
 const kick=playEvidence({preSnap:{fieldPos:70,down:4,distance:8},adjudicated:{possession:1,fieldPos:25,points:3},desc:'47-yard field goal GOOD',yards:0,team:0,period:'4',clock:72,gl:101,score:[3,0]},[0,0]);
 const t=apply(s,{kind:'PLAY',sourceGl:101,evidence:kick});assert.equal(t.units[0].offense,100);assert.equal(t.units[1].offense,s.units[1].offense);assert.equal(t.units[0].pressure.LATE.n,s.units[0].pressure.LATE.n+1);
});
const population=[];
test('paired complete games and metric ranges across two quarter modes, three strength pairings, 16 seeds each, plus 8 forced OT',()=>{
 for(const q of [600,900])for(const [a,b] of [[85,85],[93,83],[83,93]])for(let seed=1;seed<=16;seed++)run(q,a,b,seed,false);
 for(const q of [600,900])for(let seed=1;seed<=4;seed++)run(q,85,85,seed,true);
 return {games:population.length,matched:population.filter(x=>x.match).length,forcedOT:population.filter(x=>x.forcedOT).length,observedOT:population.filter(x=>x.ot).length,playFrames:population.reduce((s,x)=>s+x.plays,0),recoveryFrames:population.reduce((s,x)=>s+x.recovery,0)};
 function run(q,a,b,seed,forcedOT){
   const g=fixture(seed,q,a,b);g.speed=50;
   if(forcedOT){g.quarter=4;g.activePeriod='4';E.finishPeriod(g);}
   const before=hash(g);const stock=E.project([g],1000)[0],r=projectNcgDraft(g,1000);
   const match=hash(stock)===hash(r.draft);assert(match,'paired game '+q+'/'+a+'/'+b+'/'+seed+'/'+forcedOT);assert.equal(hash(g),before);assert.equal(r.draft.lifecycle,'FINAL_PENDING');
   const s=replay(g,r.frames),v=metrics(s);checkMetricView(v);assert.equal(v[0].strength.value,a);assert.equal(v[1].strength.value,b);
   const plays=r.frames.filter(x=>x.kind==='PLAY'),recovery=r.frames.length-plays.length;
   assert.equal(plays.length,r.draft.history.filter(x=>x.preSnap&&x.adjudicated).length);
   for(const f of plays)fieldChart(f.evidence);
   population.push({q,a,b,seed,forcedOT,match,ot:!!stock.overtime,plays:plays.length,recovery,score:[E.total(stock,0),E.total(stock,1)],gl:stock.glSeconds,
     finalFatigue:v.map(t=>t.fatigue.value),finalMomentum:v.map(t=>t.momentum.value),finalPoise:v.map(t=>t.poise.value)});
 }
});
test('speed and arbitrary chunk invariance including replayed status and schematic field evidence',()=>{
 const g=fixture(22,600);const base=projectNcgDraft(g,21600);const bv=metrics(replay(g,base.frames));
 for(const speed of [4,10,20,50]){const x=structuredClone(g);x.speed=speed;const r=projectNcgDraft(x,21600);assert.equal(hash(r.draft),hash(base.draft));assert.deepEqual(r.frames,base.frames);assert.deepEqual(metrics(replay(x,r.frames)),bv);}
 let now=structuredClone(g),frames=[],s=initial(g),i=0;const chunks=[17,3,41,1,67,19,5];
 while(!E.FINALISH.has(now.lifecycle)&&i<2000){const r=projectNcgDraft(now,chunks[i%chunks.length]);now=r.draft;frames.push(...r.frames);for(const f of r.frames)s=apply(s,f,i+1);i++;}
 assert.equal(hash(now),hash(base.draft));assert.deepEqual(frames,base.frames);assert.deepEqual(metrics(s),bv);return {chunkCalls:i};
});
const report={baseline:'a3209c59d353541f064e9fe402f601d9f36a6f75',scope:'Local isolated stock-source + NCG candidate modules. No deployment, no actual DB or live UI.',passed:tests.filter(x=>x.status==='PASS').length,failed:tests.filter(x=>x.status==='FAIL').length,tests,population};
console.log(JSON.stringify(report,null,2));if(report.failed)process.exitCode=1;
