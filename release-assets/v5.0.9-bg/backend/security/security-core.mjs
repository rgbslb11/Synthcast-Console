import assert from 'node:assert/strict';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';

export const MAX_JSON_BYTES=64*1024;
export const SESSION_RE=/^bg509-[a-f0-9]{16}$/;
export const IDEMPOTENCY_RE=/^[A-Za-z0-9._~-]{16,128}$/;
export const FINAL_GAME_IDS=Object.freeze([]);
export const LEGACY_GAME_IDS=Object.freeze(["BG0001","BG0002","BG0003","BG0004","BG0005","BG0006","BG0007","BG0008","BG0009","BG0010","BG0011","BG0012","BG0013","BG0014","BG0015","BG0016","BG0017","BG0018","BG0019","BG0020","BG0021","BG0022","BG0023","BG0024","BG0025","BG0026","BG0027","BG0028"]);
// Stable release-local identities: existing 28 persisted positions are never renumbered.
export const ACTIVE_GAME_IDS=Object.freeze([...LEGACY_GAME_IDS,'BG0029','BG0030']);
export function activeIdsForSize(size){
  if(size===LEGACY_GAME_IDS.length)return LEGACY_GAME_IDS;
  if(size===ACTIVE_GAME_IDS.length)return ACTIVE_GAME_IDS;
  throw new SecurityError('ACTIVE_GAME_COUNT_INVALID',504);
}
export const CANONICAL_GAME_IDS=ACTIVE_GAME_IDS;
export const PRIVATE_GAME_KEYS=new Set([
  'seedHex','rngState','history','runHistory','coinTossAudit','pendingRandom',
  'operatorToken','operator_token','operator_token_hash','schedulerSecret','deadman',
  'pendingPlay','awayPower','homePower','editSnapshot','editResume','weatherAudit','endgameOffensiveTimeoutTeam'
]);

export class SecurityError extends Error{
  constructor(code,status,message=code){super(message);this.name='SecurityError';this.code=code;this.status=status;}
}

export function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  if(typeof value==='number'&&!Number.isFinite(value))throw new SecurityError('INVALID_NUMBER',400);
  return value;
}
export function canonicalJson(value){return JSON.stringify(canonical(value));}
export function sha256(value){return createHash('sha256').update(typeof value==='string'?value:canonicalJson(value)).digest('hex');}

export function requireAllowedOrigin(origin,allowed){
  if(!origin||!allowed.includes(origin))throw new SecurityError('ORIGIN_DENIED',403);
  return origin;
}
export function requireMethod(actual,allowed){
  if(!allowed.includes(actual))throw new SecurityError('METHOD_NOT_ALLOWED',405);
}
export function requireBodySize(raw){
  const size=new TextEncoder().encode(raw??'').length;
  if(size>MAX_JSON_BYTES)throw new SecurityError('BODY_TOO_LARGE',413);
  return size;
}
export function parseJsonObject(raw){
  requireBodySize(raw);
  let value;
  try{value=JSON.parse(raw);}catch{throw new SecurityError('INVALID_JSON',400);}
  if(!value||Array.isArray(value)||typeof value!=='object')throw new SecurityError('JSON_OBJECT_REQUIRED',400);
  return value;
}
export function requireSessionSlug(slug){
  if(!SESSION_RE.test(String(slug??'')))throw new SecurityError('SESSION_NOT_FOUND',404);
  return slug;
}
export function requireIdempotencyKey(key){
  if(!IDEMPOTENCY_RE.test(String(key??'')))throw new SecurityError('IDEMPOTENCY_KEY_REQUIRED',400);
  return key;
}
export function requireExpectedVersion(value){
  if(!Number.isSafeInteger(value)||value<0)throw new SecurityError('EXPECTED_VERSION_REQUIRED',400);
  return value;
}
export function requireChairman(identity){
  if(!identity?.userId)throw new SecurityError('AUTHENTICATION_REQUIRED',401);
  if(identity.active!==true||identity.role!=='CHAIRMAN')throw new SecurityError('CHAIRMAN_FORBIDDEN',403);
  return identity.userId;
}

export function publicGame(game){
  const strip=value=>{
    if(Array.isArray(value))return value.map(strip);
    if(!value||typeof value!=='object')return value;
    return Object.fromEntries(Object.entries(value).filter(([key])=>!PRIVATE_GAME_KEYS.has(key)).map(([key,item])=>[key,strip(item)]));
  };
  const out=strip(structuredClone(game));
  if(out.coinToss&&typeof out.coinToss==='object')delete out.coinToss.seedHex;
  return out;
}

export function composeDisplayBoard(finals,active){
  if(!Array.isArray(finals)||finals.length!==0)throw new SecurityError('FINAL_SNAPSHOT_COUNT_INVALID',504);
  if(!Array.isArray(active))throw new SecurityError('ACTIVE_GAME_COUNT_INVALID',504);
  const expectedIds=activeIdsForSize(active.length);
  for(const game of finals){
    if(game?.lifecycle!=='READY'||game?.activity!=='FINAL'||game?.immutableFinal!==true)throw new SecurityError('FINAL_SNAPSHOT_INVALID',504);
  }
  const combined=[...structuredClone(finals),...structuredClone(active)];
  if(new Set(combined.map(game=>game?.id)).size!==expectedIds.length)throw new SecurityError('BOARD_GAME_IDENTITY_INVALID',504);
  if(new Set(combined.map(game=>game?.kickoffOrder)).size!==expectedIds.length)throw new SecurityError('BOARD_ORDER_INVALID',504);
  const ordered=combined.sort((a,b)=>a.kickoffOrder-b.kickoffOrder||String(a.id).localeCompare(String(b.id)));
  if(ordered.some((game,index)=>game?.id!==expectedIds[index]||game?.kickoffOrder!==index+1))throw new SecurityError('BOARD_CANONICAL_IDENTITY_INVALID',504);
  // Persisted identity order is independent of chronological presentation. Existing
  // 28-game receipts stay exactly as before; newly appended games appear at kickoff.
  if(expectedIds===LEGACY_GAME_IDS)return ordered;
  if(ordered.some(g=>!Number.isFinite(Date.parse(g.kickoffZulu))))throw new SecurityError('BOARD_KICKOFF_INVALID',504);
  return ordered.sort((a,b)=>Date.parse(a.kickoffZulu)-Date.parse(b.kickoffZulu)||a.kickoffOrder-b.kickoffOrder);
}

export function persistedRead(session,{operator=false}={}){
  requireSessionSlug(session.publicSlug);
  const active=structuredClone(operator?session.state:session.state.map(publicGame));
  const state=session.finals?composeDisplayBoard(operator?session.finals:session.finals.map(publicGame),active):active;
  return {
    public_slug:session.publicSlug,
    engine_version:session.engineVersion,
    week_key:session.weekKey,
    state_version:session.stateVersion,
    state,
    immutable_final_count:session.finals?.length??0,
    active_game_count:session.state.length
  };
}

export function schedulerSignature(secret,{timestamp,nonce,body}){
  return createHmac('sha256',secret).update(`${timestamp}\n${nonce}\n${sha256(body)}`).digest('hex');
}
export function verifySchedulerSignature(secret,input,{nowMs=Date.now(),windowMs=60_000}={}){
  if(!Number.isSafeInteger(input.timestamp)||Math.abs(nowMs-input.timestamp)>windowMs)throw new SecurityError('SCHEDULER_TIMESTAMP_INVALID',403);
  requireIdempotencyKey(input.nonce);
  const expected=Buffer.from(schedulerSignature(secret,input),'hex'),actual=Buffer.from(String(input.signature??''),'hex');
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))throw new SecurityError('SCHEDULER_UNAUTHORIZED',403);
  return true;
}

export class InMemoryAuthoritativeStore{
  constructor(){this.sessions=new Map();this.requests=new Map();this.events=[];}
  installSession(session){
    assert.equal(session.weekKey,'2026-27-BG');
    assert.equal(session.engineVersion,'GC-5.0.9.BG');
    requireSessionSlug(session.publicSlug);
    this.sessions.set(session.publicSlug,structuredClone(session));
  }
  read(slug,options){
    requireSessionSlug(slug);
    const session=this.sessions.get(slug);if(!session)throw new SecurityError('SESSION_NOT_FOUND',404);
    return persistedRead(session,options);
  }
  commit({slug,actorId,idempotencyKey,request,expectedVersion,mutate}){
    requireSessionSlug(slug);requireIdempotencyKey(idempotencyKey);requireExpectedVersion(expectedVersion);
    if(!actorId)throw new SecurityError('ACTOR_REQUIRED',401);
    const session=this.sessions.get(slug);if(!session)throw new SecurityError('SESSION_NOT_FOUND',404);
    const requestHash=sha256(request),key=`${session.sessionId}|${actorId}|${idempotencyKey}`;
    const prior=this.requests.get(key);
    if(prior){
      if(prior.requestHash!==requestHash)throw new SecurityError('IDEMPOTENCY_CONFLICT',409);
      return {...structuredClone(prior.response),replayed:true};
    }
    if(session.stateVersion!==expectedVersion)throw new SecurityError('VERSION_CONFLICT',409);
    const draft=structuredClone(session),result=mutate(draft);
    if(!result||!Array.isArray(result.events)||result.events.length===0)throw new SecurityError('AUDIT_EVENTS_REQUIRED',400);
    if(sha256(draft.finals??null)!==sha256(session.finals??null))throw new SecurityError('IMMUTABLE_FINALS_CHANGED',409);
    draft.stateVersion++;
    this.sessions.set(slug,draft);
    const response={public_slug:slug,state_version:draft.stateVersion,state:structuredClone(draft.state)};
    this.events.push(...result.events.map(event=>({...structuredClone(event),sessionId:draft.sessionId,stateVersion:draft.stateVersion,actorId})));
    this.requests.set(key,{requestHash,response:structuredClone(response)});
    return {...response,replayed:false};
  }
}
