import {createHash} from 'node:crypto';
export const MODEL='GC-NCG-STATUS-1';
export const PARAMETERS=Object.freeze({offenseLoad:.9,defenseLoad:1.2,yardLoad:.02,yardCap:30,benchRecovery:.25,kneelLoad:.3,breakHalfLife:600,momentumWindow:12,recency:.85,minMomentum:4,minPoise:4,priorSuccess:2,priorFailure:2});
const P=PARAMETERS, clamp=(v,lo=0,hi=100)=>Math.min(hi,Math.max(lo,v)), validRating=x=>Number.isFinite(x)&&x>=0&&x<=100;
const key=['overall','offense','defense'];
const validTeam=t=>t&&typeof t.id==='string'&&t.id.length>0&&key.every(k=>validRating(t[k]));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const sha=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const fail=(m)=>{throw new Error('BLOCKED_STATUS: '+m);};
function blank(){return {offense:0,defense:0,pressure:{CRITICAL:{n:0,s:0},LATE:{n:0,s:0},OT:{n:0,s:0}}};}
export function initialStatus({sessionId,gameId,runId,teams,stickyCorrection=false}){
  if(![sessionId,gameId,runId].every(v=>typeof v==='string'&&v.length)||!Array.isArray(teams)||teams.length!==2||!teams.every(validTeam)||teams[0].id===teams[1].id)fail('manifest/identity');
  return {model:MODEL,sessionId,gameId,runId,teams:structuredClone(teams),units:[blank(),blank()],momentum:[],cursor:0,revision:0,lastDigest:null,sourceGl:0,lastPlayHistoryIndex:-1,stickyCorrection:Boolean(stickyCorrection)};
}
const target=p=>Math.max(1,p.distance*(p.down===1?.4:p.down===2?.6:1));
function success(p){
  if(p.defensiveScore||p.giveaway||p.tod)return false;
  if(p.offensiveScore)return true;
  if(!p.scrimmage||p.creditedYards===null)return false;
  if(p.down>=3)return p.conversion;
  return p.creditedYards>=target(p);
}
function signedOutcome(p){
  if(p.category==='KNEEL'||p.category==='PUNT')return null;
  if(p.defensiveScore||p.giveaway||p.tod)return -1;
  if(p.category==='FIELD_GOAL')return p.offensiveScore?.7:-.65;
  if(p.tryKind)return p.offensiveScore?.65:-.65;
  if(p.offensiveScore||p.conversion)return 1;
  if(!p.scrimmage||p.creditedYards===null)fail('missing normalized performance evidence');
  return clamp((p.creditedYards-target(p))/target(p),-1,1);
}
function pressureStratum(p){
  if(p.category==='PUNT'||p.category==='KNEEL')return null;
  if(p.period.includes('OT'))return 'OT';
  if(p.period==='4'&&p.clock<=120&&Math.abs(p.preResolutionScore[0]-p.preResolutionScore[1])<=8)return 'LATE';
  if(p.scrimmage&&p.down>=3)return 'CRITICAL';
  return null;
}
// Server journal passes an ordered, committed frame. No browser callers.
// Durable journal handles old retry IDs; exact last-frame retry here is idempotent.
export function applyCommittedFrame(state,env){
  if(!env||env.sessionId!==state.sessionId||env.gameId!==state.gameId||env.runId!==state.runId||env.committed!==true)fail('wrong or uncommitted source identity');
  const {frameSequence:seq,sourceRevision:rev,frame}=env;
  if(!Number.isInteger(seq)||seq<1||!Number.isInteger(rev)||rev<1||!frame)fail('invalid version');
  const digest=sha([env.sessionId,env.gameId,env.runId,seq,rev,frame]);
  if(seq===state.cursor){if(digest!==state.lastDigest)fail('conflicting duplicate');return state;}
  if(seq!==state.cursor+1||rev<state.revision)fail('source gap or out of order');
  if(!Number.isInteger(frame.sourceGl)||frame.sourceGl<state.sourceGl)fail('source GL regression');
  // Copy only compact analytic state; never mutate prior observations.
  const s=structuredClone(state);
  s.cursor=seq;s.revision=rev;s.lastDigest=digest;s.sourceGl=frame.sourceGl;
  if(frame.kind==='CORRECTION'){s.stickyCorrection=true;return s;}
  if(s.stickyCorrection)return s;
  if(frame.kind==='BREAK_RECOVERY'){
    if(frame.seconds!==1||typeof frame.label!=='string')fail('invalid recovery evidence');
    const factor=2**(-frame.seconds/P.breakHalfLife);
    for(const u of s.units){u.offense*=factor;u.defense*=factor;}return s;
  }
  if(frame.kind!=='PLAY')fail('unknown frame kind');
  if(!Number.isInteger(frame.sourceHistoryIndex)||frame.sourceHistoryIndex<=s.lastPlayHistoryIndex)fail('duplicate or non-monotone play history index');
  s.lastPlayHistoryIndex=frame.sourceHistoryIndex;
  const p=frame.evidence, t=p?.team, d=1-t;
  if(![0,1].includes(t)||!Number.isInteger(p.distance)||p.distance<1||!Number.isInteger(p.down)||p.down<1||p.down>4||typeof p.period!=='string'||!Number.isInteger(p.clock)||p.gl!==frame.sourceGl||!Array.isArray(p.preResolutionScore)||p.preResolutionScore.length!==2||!p.preResolutionScore.every(Number.isFinite)||!['RUN','FUMBLE_LOST','COMPLETE','INCOMPLETE','INTERCEPTION','SACK','KNEEL','FIELD_GOAL','PUNT','EXTRA_POINT','TWO_POINT_TRY'].includes(p.category)||!['scrimmage','giveaway','tod','offensiveScore','defensiveScore','conversion'].every(k=>typeof p[k]==='boolean')||(p.creditedYards!==null&&!Number.isFinite(p.creditedYards)))fail('invalid play');
  if(p.scrimmage){
    const a=p.category==='KNEEL'?P.kneelLoad:P.offenseLoad, b=p.category==='KNEEL'?P.kneelLoad:P.defenseLoad;
    const extra=p.category==='KNEEL'?0:P.yardLoad*Math.min(P.yardCap,Math.abs(p.creditedYards??0));
    s.units[t].offense=clamp(s.units[t].offense+a+extra);s.units[d].defense=clamp(s.units[d].defense+b+extra);
    s.units[t].defense=clamp(s.units[t].defense-P.benchRecovery);s.units[d].offense=clamp(s.units[d].offense-P.benchRecovery);
  }
  const v=signedOutcome(p);if(v!==null)s.momentum=[...s.momentum,t===0?v:-v].slice(-P.momentumWindow);
  const stratum=pressureStratum(p);
  if(stratum){const result=success(p);s.units[t].pressure[stratum].n++;s.units[d].pressure[stratum].n++;s.units[t].pressure[stratum].s+=Number(result);s.units[d].pressure[stratum].s+=Number(!result);}
  return s;
}
const entry=(status,value,detail={})=>({status,value,...detail});
export function teamStatusView(s,{launched=false,editing=false,stickyCorrection=false}={}){
  const blocked=s.stickyCorrection||stickyCorrection||editing;
  let weighted=0,weightSum=0;
  s.momentum.forEach((v,i)=>{const w=P.recency**(s.momentum.length-1-i);weighted+=v*w;weightSum+=w;});
  const m=s.momentum.length>=P.minMomentum?clamp(50+50*weighted/weightSum):null;
  return {model:MODEL,sessionId:s.sessionId,gameId:s.gameId,runId:s.runId,sourceRevision:s.revision,frameSequence:s.cursor,sourceGl:s.sourceGl,
    teams:s.teams.map((t,i)=>{
      const u=s.units[i],n=Object.values(u.pressure).reduce((a,v)=>a+v.n,0),wins=Object.values(u.pressure).reduce((a,v)=>a+v.s,0);
      return {id:t.id,
      fatigue:blocked?entry('BLOCKED',null):launched?entry('ESTIMATE',Math.max(u.offense,u.defense),{offenseUnit:u.offense,defenseUnit:u.defense,gameOnly:true}):entry('NOT_MEASURED',null,{gameOnlyAtLaunch:0}),
      strength:entry('LOCKED_SOURCE',t.overall,{offense:t.offense,defense:t.defense}),
      momentum:blocked?entry('BLOCKED',null):!launched||s.momentum.length===0?entry('BASELINE',50,{sample:0}):m===null?entry('INSUFFICIENT_DATA',null,{sample:s.momentum.length}):entry('ESTIMATE',i===0?m:100-m,{sample:s.momentum.length}),
      poise:blocked?entry('BLOCKED',null):!launched?entry('NOT_MEASURED',null,{sample:0}):n<P.minPoise?entry('INSUFFICIENT_DATA',null,{sample:n}):entry('ESTIMATE',100*(wins+P.priorSuccess)/(n+P.priorSuccess+P.priorFailure),{sample:n,successful:wins,pressure:structuredClone(u.pressure)})};
    })};
}
