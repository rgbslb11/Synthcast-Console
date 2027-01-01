// Isolated private-draft NCG driver. Existing engine is the only football writer.
import * as stock from '../../../v5.0.9/backend/runtime/engine.mjs';
import {isResolved,playEvidence} from './play-evidence.mjs';
const held=g=>Boolean(g.operatorPaused||g.editing||g.delayed||g.lifecycle==='EDIT'||g.lifecycle==='DELAY');
export function finalOriginEdit(g){
  if(!(g.editing||g.lifecycle==='EDIT'))return false;
  const origin=g.editResume?.lifecycle, snap=g.editSnapshot;
  if(typeof origin!=='string'||!snap||snap.lifecycle!==origin)throw new Error('BLOCKED_EDIT_LINEAGE');
  if(!stock.FINALISH.has(origin))return false;
  if(!Number.isInteger(snap.glSeconds)||snap.glSeconds<0||g.glSeconds!==snap.glSeconds)throw new Error('BLOCKED_FINAL_GL_CONFLICT');
  return true;
}
const score=g=>[stock.total(g,0),stock.total(g,1)];
// Input is never modified. Like stock.project: floor, clamp, apply effective AUTO speed.
// Pure observation output needs atomic persistence by caller BEFORE publication/metric consumption.
export function projectNcgDraft(game,wallSeconds,{capture=true}={}){
  if(!Number.isFinite(wallSeconds))throw new Error('INVALID_ELAPSED');
  const draft=structuredClone(game), frames=[];
  const w=Math.max(0,Math.min(21600,Math.floor(wallSeconds)));
  if(finalOriginEdit(draft)||w===0||stock.FINALISH.has(draft.lifecycle)||draft.lifecycle==='UNLAUNCHED')return {draft,frames};
  const speed=!held(draft)&&draft.auto&&stock.SPEEDS.includes(Number(draft.speed))?Number(draft.speed):1;
  const seconds=w*speed;
  if(!capture){stock.advanceGame(draft,seconds);return {draft,frames};}
  for(let i=0;i<seconds&&!stock.FINALISH.has(draft.lifecycle)&&draft.lifecycle!=='UNLAUNCHED';i++){
    if(finalOriginEdit(draft))break;
    const before={score:score(draft),count:draft.history.length,gl:draft.glSeconds,breakSeconds:draft.breakSeconds,breakLabel:draft.breakLabel,held:held(draft)};
    stock.advanceGame(draft,1);
    const delta=draft.history.slice(before.count),resolved=delta.filter(isResolved);
    if(resolved.length>1)throw new Error('BLOCKED_MULTIPLE_PLAYS_PER_SECOND');
    if(resolved.length===1){const raw=resolved[0],sourceHistoryIndex=before.count+delta.indexOf(raw);frames.push({kind:'PLAY',sourceGl:raw.gl,sourceHistoryIndex,evidence:playEvidence(raw,before.score)});}
    // Actual consumed synthetic break time, not elapsed GL during administrative holds.
    if(!before.held&&before.breakSeconds>0&&draft.breakSeconds===before.breakSeconds-1&&draft.glSeconds===before.gl+1){
      if(resolved.length)throw new Error('BLOCKED_BREAK_AND_PLAY_SAME_SECOND');
      frames.push({kind:'BREAK_RECOVERY',sourceGl:draft.glSeconds,seconds:1,label:before.breakLabel??''});
    }
  }
  return {draft,frames};
}
export function clockProjection(g){
  const finalEdit=finalOriginEdit(g);
  const final=stock.FINALISH.has(g.lifecycle)||finalEdit, frozen=held(g);
  return {footballSeconds:g.overtime?null:g.scoreboardSeconds,footballStatus:g.overtime?'UNTIMED':final?'FINAL':frozen?'HELD':g.breakSeconds>0?'STOPPED':g.gameClockStatus,
    gameLengthSeconds:g.glSeconds,gameLengthStatus:final?'FINAL':g.lifecycle==='UNLAUNCHED'?'NOT_STARTED':'RUNNING',masterZuluIndependent:true,
    breakRemainingSeconds:g.breakSeconds>0?g.breakSeconds:null,breakHeld:final||frozen};
}
