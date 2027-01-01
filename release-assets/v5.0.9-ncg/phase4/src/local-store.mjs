// One-game, QA-only local authority. No network/cloud or prior-release hooks.
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import * as E from '../../../v5.0.9/backend/runtime/engine.mjs';
import {lockWeather} from '../../../week14/backend/src/weather.mjs';
import {projectNcgDraft,clockProjection} from '../../phase3/src/clock-and-frame-driver.mjs';
import {broadcastTimingProjection} from '../../phase3/src/broadcast-timing.mjs';
import {initialStatus,applyCommittedFrame,teamStatusView} from '../../phase3/src/team-status.mjs';
import {projectPlayReconstruction} from '../../phase3/src/play-reconstruction.mjs';
import {statRollup} from './stats.mjs';
export const RELEASE='5.0.9_NCG', SESSION='ncg509qa-local', GAME='QA-NCG-LOCAL';
const teams=[{id:'QA-A',name:'QA Away',overall:93,offense:94,defense:91},{id:'QA-H',name:'QA Home',overall:90,offense:89,defense:92}];
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const json=JSON.stringify, parse=JSON.parse, stamp=()=>new Date().toISOString();
export class Refusal extends Error{constructor(code,status=400){super(code);this.status=status;}}
const check=(ok,code,status)=>{if(!ok)throw new Refusal(code,status)};
const init=()=>{const g=E.initialGame({id:GAME,away:teams[0].name,home:teams[1].name,gameType:'PLAYOFF',neutral:true});g.qaOnly=true;g.seedHex='00000000000000000000000000000016';g.rngState=E.seedWords(g.seedHex,g.id);g.awayPower={overall:93,offense:94,defense:91};g.homePower={overall:90,offense:89,defense:92};g.powerReady=true;return g};
const identity=g=>({releaseId:RELEASE,sessionId:SESSION,gameId:GAME,runId:g.runId});
const statusInit=(g,sticky)=>initialStatus({...identity(g),teams,stickyCorrection:sticky});
const held=g=>Boolean(g.operatorPaused||g.editing||g.delayed);
const active=g=>['ACTIVE','DELAY','EDIT'].includes(g.lifecycle);
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const safeFields=g=>({scores:[E.total(g,0),E.total(g,1)],period:g.activePeriod,lineScore:g.scores,possession:g.possession,fieldPos:g.possession===null?null:g.fieldPos,down:g.possession===null?null:g.down,distance:g.possession===null?null:g.distance,timeouts:[g.awayTimeouts,g.homeTimeouts],...clockProjection(g),quarterLength:g.quarterLengthSeconds,lifecycle:g.lifecycle,activity:g.activity,lastPlay:g.lastPlay,speed:g.speed,auto:g.auto,onAir:g.onAir,paused:g.operatorPaused,delayed:g.delayed,editing:g.editing,ot:g.overtime?{round:g.overtime.round,series:g.overtime.series,phase:g.overtime.phase}:null});
export class LocalStore{
 constructor(path=':memory:'){
  this.db=new DatabaseSync(path);this.db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS head(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, committed TEXT NOT NULL, game TEXT NOT NULL, sticky INTEGER NOT NULL, edit_token TEXT); CREATE TABLE IF NOT EXISTS revisions(revision INTEGER PRIMARY KEY, committed TEXT NOT NULL, game TEXT NOT NULL, sticky INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS journal(seq INTEGER PRIMARY KEY, revision INTEGER NOT NULL, run TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL,digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS frames(run TEXT NOT NULL, seq INTEGER NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL,digest TEXT NOT NULL,PRIMARY KEY(run,seq)); CREATE TABLE IF NOT EXISTS receipts(key TEXT PRIMARY KEY, digest TEXT NOT NULL, response TEXT NOT NULL); CREATE TABLE IF NOT EXISTS outbox(revision INTEGER PRIMARY KEY, high INTEGER NOT NULL, committed TEXT NOT NULL);');
  if(!this.db.prepare('SELECT id FROM head').get()){const g=init(),t=stamp();this.db.exec('BEGIN IMMEDIATE');try{this.db.prepare('INSERT INTO head VALUES(1,1,?,?,0,NULL)').run(t,json(g));this.db.prepare('INSERT INTO revisions VALUES(1,?,?,0)').run(t,json(g));this.db.prepare('INSERT INTO outbox VALUES(1,0,?)').run(t);this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}}
  this.cache=null;this.reconcile();
 }
 head(){const h=this.db.prepare('SELECT * FROM head WHERE id=1').get();return {...h,game:parse(h.game),sticky:!!h.sticky}}
 high(){return this.db.prepare('SELECT COALESCE(MAX(seq),0) AS n FROM journal').get().n}
 // Called only after durable commit; rebuilds entirely from stored observations after restart.
 reconcile(){const h=this.head(),g=h.game;if(this.cache?.revision===h.revision)return this.cache;
  let s=this.cache?.runId===g.runId?this.cache.status:statusInit(g,h.sticky), plays=this.cache?.runId===g.runId?[...this.cache.plays]:[];
  const rows=this.db.prepare('SELECT * FROM frames WHERE run=? AND seq>? ORDER BY seq').all(g.runId,s.cursor);
  for(const row of rows){const frame=parse(row.payload);if(digest(frame)!==row.digest)throw new Error('FRAME_DIGEST_CONFLICT');const env={...identity(g),committed:true,frameSequence:row.seq,sourceRevision:row.revision,frame};s=applyCommittedFrame(s,env);if(frame.kind==='PLAY')plays.push({seq:row.seq,revision:row.revision,...frame.evidence,reconstruction:projectPlayReconstruction(env)});}
  this.cache={revision:h.revision,runId:g.runId,status:s,plays};return this.cache;
 }
 commit(h,g,frames,{key=null,requestDigest=null,control=null,sticky=h.sticky,editToken=h.edit_token,fault=null}={}){
  const revision=h.revision+1,committed=stamp(),run=g.runId,oldRun=h.game.runId;let seq=this.high(),frameSeq=this.db.prepare('SELECT COALESCE(MAX(seq),0) n FROM frames WHERE run=?').get(run).n;
  const rec={...identity(g),revision,committedAt:committed,command:control?.command??'advance'};
  const add=(kind,payload)=>this.db.prepare('INSERT INTO journal VALUES(?,?,?,?,?,?)').run(++seq,revision,run,kind,json(payload),digest(payload));
  this.db.exec('BEGIN IMMEDIATE');
  try{
   const changed=this.db.prepare('UPDATE head SET revision=?,committed=?,game=?,sticky=?,edit_token=? WHERE id=1 AND revision=?').run(revision,committed,json(g),Number(sticky),editToken,h.revision).changes;check(changed===1,'STALE_REVISION',409);
   this.db.prepare('INSERT INTO revisions VALUES(?,?,?,?)').run(revision,committed,json(g),Number(sticky));
   if(run!==oldRun)add('RUN_TRANSITION',{from:oldRun,to:run});
   if(control)add('CONTROL',control);
   const from=g.history.length<h.game.history.length||control?.command==='restart_same_seed'?0:h.game.history.length;
   const frameByIndex=new Map(frames.filter(f=>f.kind==='PLAY').map(f=>[f.sourceHistoryIndex,f]));
   for(let i=from;i<g.history.length;i++){const raw=g.history[i],f=frameByIndex.get(i);
    if(f)add('RESOLVED_PLAY',{sourceHistoryIndex:i,evidence:f.evidence});
    else if(raw.source==='SIM')add('SIM_SCORE',{period:raw.period,gl:raw.gl,team:raw.team,points:raw.points});
    else if(['COMMERCIAL_TIMEOUT','TEAM_TIMEOUT'].includes(raw.ruling))add('TIMING',{period:raw.period,gl:raw.gl,clock:raw.clock,ruling:raw.ruling,team:raw.team??null,slot:raw.slot??null,duration:raw.duration??null,reason:raw.reason??null});
    else throw new Error('UNRECOGNIZED_HISTORY_ENTRY');
   }
   for(const f of frames)this.db.prepare('INSERT INTO frames VALUES(?,?,?,?,?)').run(run,++frameSeq,revision,json(f),digest(f));
   if(h.game.activePeriod!==g.activePeriod)add('PERIOD_TRANSITION',{from:h.game.activePeriod,to:g.activePeriod});
   if(sticky&&!h.sticky)add('CORRECTION',{command:control?.command??'unknown'});
   add('CHECKPOINT',{period:g.activePeriod,gl:g.glSeconds,clock:g.scoreboardSeconds,lifecycle:g.lifecycle});
   rec.highWatermark=seq;
   this.db.prepare('INSERT INTO outbox VALUES(?,?,?)').run(revision,seq,committed);
   if(key)this.db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(key,requestDigest,json(rec));
   if(fault==='beforeCommit')throw Error('INJECTED_PRECOMMIT');
   this.db.exec('COMMIT');
  }catch(e){this.db.exec('ROLLBACK');throw e}
  if(fault==='afterCommit')throw Error('INJECTED_LOST_RECEIPT');
  this.reconcile();return rec;
 }
 advance(wall=1,fault=null){const h=this.head();if(!active(h.game)||!wall)return null;const {draft,frames}=projectNcgDraft(h.game,wall);if(json(draft)===json(h.game))return null;return this.commit(h,draft,frames,{fault});}
 async command(req,{fault=null}={}){
  check(req?.releaseId===RELEASE&&req?.sessionId===SESSION&&req?.gameId===GAME,'WRONG_SCOPE',403);
  check(typeof req.key==='string'&&/^[a-zA-Z0-9_-]{8,128}$/.test(req.key),'INVALID_KEY');
  const requestDigest=digest(req),old=this.db.prepare('SELECT * FROM receipts WHERE key=?').get(req.key);
  if(old){check(old.digest===requestDigest,'IDEMPOTENCY_CONFLICT',409);return parse(old.response)}
  const h=this.head(),g=structuredClone(h.game),p=req.payload??{},cmd=req.command;let sticky=h.sticky,token=h.edit_token;
  check(req.expectedRevision===h.revision,'STALE_REVISION',409);check(req.runId===g.runId,'WRONG_RUN',409);
  const isActive=()=>check(g.lifecycle==='ACTIVE','NOT_ACTIVE',409), confirm=()=>check(p.confirmed===true,'CONFIRM_REQUIRED');
  switch(cmd){
   case 'quarter_length':check(g.lifecycle==='UNLAUNCHED'&&[600,900].includes(p.seconds),'INVALID_QUARTER_LENGTH');g.quarterLengthSeconds=g.scoreboardSeconds=p.seconds;break;
   case 'launch':check(g.lifecycle==='UNLAUNCHED','ALREADY_LAUNCHED',409);confirm();await lockWeather(g,stamp());E.ensureOpeningToss(g);Object.assign(g,{lifecycle:'ACTIVE',activity:'LIVE',auto:true,onAir:false,seedLocked:true,launchedAt:stamp()});break;
   case 'auto':isActive();g.auto=true;g.onAir=false;break;
   case 'on_air':isActive();g.auto=false;g.onAir=true;g.speed=1;break;
   case 'speed':isActive();check(g.auto&&E.SPEEDS.includes(p.speed),'INVALID_SPEED');g.speed=p.speed;break;
   case 'pause':isActive();g.operatorPaused=true;break;
   case 'resume':isActive();g.operatorPaused=false;break;
   case 'delay':isActive();g.delayResume={auto:g.auto,onAir:g.onAir,operatorPaused:g.operatorPaused};g.lifecycle='DELAY';g.delayed=true;g.auto=false;g.onAir=false;g.activity='DELAY';break;
   case 'resume_delay':check(g.lifecycle==='DELAY','NOT_DELAY',409);check(g.delayResume,'MISSING_DELAY_CHECKPOINT');Object.assign(g,g.delayResume,{lifecycle:'ACTIVE',delayed:false,activity:g.breakSeconds>0?'BREAK':g.overtime?'OT':'LIVE',delayResume:null});break;
   case 'edit_begin':check(['ACTIVE','DELAY','FINAL_PENDING'].includes(g.lifecycle),'EDIT_NOT_ALLOWED',409);E.beginEdit(g,{});token=randomUUID();break;
   case 'edit_cancel':check(g.lifecycle==='EDIT'&&p.editToken===token,'EDIT_TOKEN',409);E.cancelEdit(g);token=null;break;
   case 'edit_commit':{
    check(g.lifecycle==='EDIT'&&p.editToken===token,'EDIT_TOKEN',409);confirm();
    const q=p.changes??{}, allowed=['clockSeconds','possession','ballSide','yardline','down','distance','awayTimeouts','homeTimeouts','resumeAuto','hold'];
    check(Object.keys(q).some(k=>!['resumeAuto','hold'].includes(k))&&Object.keys(q).every(k=>allowed.includes(k)),'INVALID_EDIT_FIELDS');check(('ballSide' in q)===('yardline' in q),'BALL_SIDE_AND_YARDLINE_REQUIRED');
    for(const [k,max,min] of [['clockSeconds',g.quarterLengthSeconds,0],['possession',1,0],['yardline',50,1],['down',4,1],['distance',99,1],['awayTimeouts',g.overtime?1:3,0],['homeTimeouts',g.overtime?1:3,0]])if(k in q)check(integer(q[k],min,max),'INVALID_EDIT_'+k);
    if('ballSide'in q)check(['OWN','OPP'].includes(q.ballSide),'INVALID_BALL_SIDE');for(const k of ['resumeAuto','hold'])if(k in q)check(typeof q[k]==='boolean','INVALID_EDIT_'+k);
    E.commitEdit(g,q,{});sticky=true;token=null;break;
   }
   case 'overtime_timeout':isActive();check(E.callOvertimeTimeout(g,p.team),'OT_TIMEOUT_NOT_ALLOWED');break;
   case 'end':check(['ACTIVE','DELAY'].includes(g.lifecycle),'END_NOT_ALLOWED',409);confirm();E.finishGame(g,'QA manual end');sticky=true;break;
   case 'lock':check(g.lifecycle==='FINAL_PENDING','NOT_FINAL_PENDING',409);g.lifecycle='LOCKED';g.locked=true;break;
   case 'unlock':check(g.lifecycle==='LOCKED','NOT_LOCKED',409);confirm();g.lifecycle='FINAL_PENDING';g.locked=false;break;
   case 'restart_same_seed':check(['UNLAUNCHED','FINAL_PENDING','LOCKED'].includes(g.lifecycle),'RESTART_NOT_ALLOWED',409);confirm();E.reset(g,false,'QA restart');break;
   case 'accept':case 'publish':throw new Refusal('QA_FORBIDDEN',403);
   default:throw new Refusal('COMMAND_NOT_IMPLEMENTED',422);
  }
  return this.commit(h,g,[],{key:req.key,requestDigest,control:{command:cmd},sticky,editToken:token,fault});
 }
 snapshot(chairman=false){const h=this.head(),g=h.game,c=this.reconcile(),blocked=h.sticky||g.editing,plays=blocked?[]:c.plays,scoreboard=safeFields(g);
  const status=teamStatusView(c.status,{launched:g.lifecycle!=='UNLAUNCHED',editing:g.editing,stickyCorrection:h.sticky});
  const stats=statRollup(g,plays,blocked);
  const v={...identity(g),engineLineage:E.ENGINE_VERSION,contractVersion:'GC-NCG-LOCAL-1',environment:'QA_ONLY',revision:h.revision,eventHighWatermark:this.high(),committedAt:h.committed,masterZulu:stamp(),teams:teams.map(({id,name})=>({id,name})),scoreboard,derivedStatus:blocked?'BLOCKED':'AVAILABLE',teamStatus:status,stats,wp:{status:'BLOCKED',reason:'Validated NCG probability artifact and locked finalists unavailable',values:[null,null]},plays,fixture:{venue:'QA fixture - venue not locked',network:'Not assigned',kickoff:'Not locked',neutral:true}};
  if(!chairman){if(blocked)v.scoreboard.lastPlay='Details blocked after correction or while editing';for(const k of ['speed','auto','onAir','paused','delayed','editing','breakRemainingSeconds','breakHeld'])delete v.scoreboard[k];}if(chairman)Object.assign(v,{broadcastTiming:broadcastTimingProjection(g),editToken:h.edit_token,stickyCorrection:h.sticky,operations:{scheduler:'LOCAL_QA',outboxRevision:h.revision,projectedRevision:c.revision,journalCount:v.eventHighWatermark,commandReceipts:this.db.prepare('SELECT count(*) n FROM receipts').get().n,storage:'SQLite WAL / FULL'},ratings:structuredClone(teams)});
  return v;
 }
 events({after=0,through=this.high(),limit=50,chairman=false}={}){check(integer(after,0,Number.MAX_SAFE_INTEGER)&&integer(through,after,this.high())&&integer(limit,1,250),'INVALID_CURSOR');const h=this.head(),rows=this.db.prepare('SELECT * FROM journal WHERE seq>? AND seq<=? ORDER BY seq LIMIT ?').all(after,through,limit);return {after,through,nextSequence:rows.at(-1)?.seq??after,events:rows.filter(r=>r.run===h.game.runId&&(chairman||(!h.sticky&&!h.game.editing&&['SIM_SCORE','RESOLVED_PLAY','TIMING','PERIOD_TRANSITION'].includes(r.kind)))).map(r=>({seq:r.seq,revision:r.revision,runId:r.run,kind:r.kind,payload:parse(r.payload)}))};}
 close(){this.db.close()}
}
