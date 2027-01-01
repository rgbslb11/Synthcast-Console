import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../../v5.0.9/backend/runtime/engine.mjs';
import { normalizePlays } from '../../v5.1.0-week14/backend/edge/reporting/normalize.mjs';
import { teamStatistics } from '../../v5.1.0-week14/backend/edge/reporting/statistics.mjs';
import { fieldState } from '../../v5.1.0-week14/backend/edge/reporting/field.mjs';
import { scoreboardState } from '../../v5.1.0-week14/backend/edge/reporting/scoreboard.mjs';
import { calculate } from '../../v5.1.0-week14/backend/edge/reporting/illustrative-wp.mjs';
const contract=JSON.parse(fs.readFileSync('release-assets/v5.1.0/data-contract.v1.json','utf8'));
const ctx={sessionId:'qa-ncg-contract',engineVersion:E.ENGINE_VERSION};
function game(seed=1,q=600){
  const g=E.initialGame({id:'QA-NCG-01',away:'QA Team A',home:'QA Team B',awayCode:'QA-A',homeCode:'QA-B',neutral:true,gameType:'PLAYOFF'});
  g.seedHex=seed.toString(16).padStart(32,'0');g.rngState=E.seedWords(g.seedHex,g.id);
  g.awayPower={overall:85,offense:85,defense:85};g.homePower={overall:85,offense:85,defense:85};g.powerReady=true;
  g.qaOnly=true;g.lifecycle='ACTIVE';g.activity='LIVE';g.quarterLengthSeconds=q;g.scoreboardSeconds=q;E.ensureOpeningToss(g);g.possession=0;
  return g;
}
const results=[];
function probe(id,fn){try{results.push({id,status:'PASS',evidence:fn()});}catch(e){results.push({id,status:'FAIL',evidence:String(e.message)});}}
const expectError=(f,re)=>{let msg;try{f();}catch(e){msg=e.message;}assert.match(msg??'',re);return msg;};
const resolve=(g,p={})=>E.applyPlay(g,{team:g.possession,desc:'Run for 5 yards in bounds',yards:5,points:0,turnover:false,punt:false,fg:false,first:false,inBounds:true,incomplete:false,edgeAtSnap:0,strategy:'NORMAL',...p});
probe('inventory counts',()=>{const n=['scoreboard','teamStatistics','playAttributes','possessionFeatures','probabilityFeatures'].map(k=>contract[k].length);assert.deepEqual(n,[17,27,22,2,1]);return n;});
probe('regulation resolved play mapping',()=>{const g=game();resolve(g);const p=normalizePlays(g,ctx),s=teamStatistics(g,p);assert.equal(p.length,1);assert.equal(p[0].creditedYards,5);assert.equal(s[0].rushingYards,5);assert.deepEqual(Object.keys(s[0]),contract.teamStatistics);assert.deepEqual(Object.keys(scoreboardState(g,p).scoreboard),contract.scoreboard);assert(contract.playAttributes.every(k=>Object.hasOwn(p[0],k)));return {plays:p.length,statisticsKeys:Object.keys(s[0]).length,scoreboardKeys:Object.keys(scoreboardState(g,p).scoreboard).length,playKeys:contract.playAttributes.length};});
probe('postseason commercial record',()=>{const g=game();g.scoreboardSeconds=500;assert.equal(E.registerOfficiatingStoppage(g,'REPLAY'),true);assert.equal(g.history[0].ruling,'COMMERCIAL_TIMEOUT');return {recordKind:g.history[0].ruling,adapterError:expectError(()=>normalizePlays(g,ctx),/UNKNOWN_HISTORY_RECORD/)};});
probe('overtime resolved event',()=>{const g=game(22);g.quarter=4;g.activePeriod='4';g.scoreboardSeconds=0;E.finishPeriod(g);g.auto=true;E.advanceGame(g,205);const play=g.history.find(x=>x.preSnap);assert(play);assert.match(String(play.period),/OT/);return {ruling:play.ruling,period:play.period,adapterError:expectError(()=>normalizePlays(g,ctx),/OVERTIME_SNAP_UNSUPPORTED|UNKNOWN_HISTORY_RECORD/)};});
probe('one-point OT scoring record',()=>{const g=game();g.activePeriod='OT';E.score(g,0,1);assert.equal(g.history[0].points,1);return expectError(()=>normalizePlays(g,ctx),/UNKNOWN_HISTORY_RECORD/);});
probe('OT timeout',()=>{const g=game();g.quarter=4;g.activePeriod='4';g.scoreboardSeconds=0;E.finishPeriod(g);assert.equal(E.callOvertimeTimeout(g,0),true);return {ruling:g.history[0].ruling,adapterError:expectError(()=>normalizePlays(g,ctx),/UNKNOWN_HISTORY_RECORD/)};});
probe('OT live field',()=>{const g=game();g.quarter=4;g.activePeriod='4';g.scoreboardSeconds=0;E.finishPeriod(g);assert.equal(g.fieldPos,75);const f=fieldState(g);assert.equal(f.availability.reason,'OVERTIME_FIELD_UNAVAILABLE');return {engineFieldPos:g.fieldPos,adapter:f.availability.reason};});
probe('punt touchback credit ambiguity',()=>{const g=game();g.fieldPos=60;g.down=4;resolve(g,{desc:'Punt · 48 net yards',yards:48,punt:true,first:false});const p=normalizePlays(g,ctx)[0],s=teamStatistics(g,[p]);assert.equal(p.ruling,'PUNT_TOUCHBACK');assert.equal(g.fieldPos,20);assert.equal(s[0].netPuntYards,48);return {raw:p.rawYards,opponentOwn:g.fieldPos,netPuntYards:s[0].netPuntYards,fieldDisplacement:100-g.fieldPos-60};});
probe('pending snap counted before committed play',()=>{const g=game(99);E.generatePlay(g);assert.equal(g.teamPlayCount[0],1);assert.equal(g.history.filter(h=>h.preSnap).length,0);return {counter:g.teamPlayCount[0],resolved:0};});
probe('multi-play advancement batch',()=>{const g=game(3);g.auto=true;E.advanceGame(g,150);const plays=g.history.filter(h=>h.preSnap&&h.adjudicated);assert(plays.length>=2);return {resolved:plays.length,clockSequence:plays.map(p=>p.clock),batchEndClock:g.scoreboardSeconds,missingResolvedTimeoutCounts:plays.every(p=>!Object.hasOwn(p,'awayTimeouts')&&!Object.hasOwn(p,'homeTimeouts'))};});
const w={gameId:'QA-NCG-01',runId:'QA-R01',eventId:'fixture',favoriteTeamId:'QA-A',otherTeamId:'QA-B',sequence:0,stateRevision:1,favoriteScore:0,otherScore:0,pregameMargin:7,kind:'kickoff',possessionTeamId:'QA-A',period:1,quarterSeconds:600,clockSeconds:600,yardsToGoal:75};
probe('illustrative prior',()=>{const x=calculate(w);assert(Math.abs(x.probability-1/(1+Math.exp(-.14*7)))<1e-12);return {model:x.modelId,p:x.probability,calibration:x.calibrationStatus};});
probe('illustrative nonterminal OT and contextual omissions',()=>{const base={...w,kind:'possession_end',period:4,clockSeconds:30};const a=calculate({...base,down:1,distance:1,awayTimeouts:3,homeTimeouts:3}),b=calculate({...base,down:4,distance:20,awayTimeouts:0,homeTimeouts:0});const ot=calculate({...base,period:'OT',clockSeconds:0});assert.equal(a.probability,b.probability);assert.equal(ot.probability,null);return {contextA:a.probability,contextB:b.probability,ot:ot.status};});
probe('postseason 10-minute complete game',()=>{const g=game(5,600);g.auto=true;E.advanceGame(g,40000);assert.equal(g.lifecycle,'FINAL_PENDING');return {resolved:g.history.filter(h=>h.preSnap).length,commercials:g.history.filter(h=>h.ruling==='COMMERCIAL_TIMEOUT').length,adapterError:expectError(()=>normalizePlays(g,ctx),/UNKNOWN_HISTORY_RECORD|OVERTIME_SNAP_UNSUPPORTED/)};});
probe('postseason 15-minute complete game',()=>{const g=game(6,900);g.auto=true;E.advanceGame(g,40000);assert.equal(g.lifecycle,'FINAL_PENDING');return {resolved:g.history.filter(h=>h.preSnap).length,commercials:g.history.filter(h=>h.ruling==='COMMERCIAL_TIMEOUT').length,adapterError:expectError(()=>normalizePlays(g,ctx),/UNKNOWN_HISTORY_RECORD|OVERTIME_SNAP_UNSUPPORTED/)};});
console.log(JSON.stringify(results,null,2));if(results.some(x=>x.status==='FAIL'))process.exitCode=1;
