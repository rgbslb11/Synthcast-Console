import {hasTwoMinuteTimeout,nextPostseasonBreak,usesPostseasonTiming} from '../../../v5.0.9/backend/runtime/game-timing.mjs';
import {finalOriginEdit} from './clock-and-frame-driver.mjs';
const finalish=new Set(['FINAL_PENDING','FINAL','LOCKED','READY']);
const validSlot=k=>{if(typeof k!=='string')return false;const m=/^Q([1-4])-(TV-([1-4])|TWO-MINUTE)$/.exec(k);return !!m&&(m[2]==='TWO-MINUTE'?[2,4].includes(Number(m[1])):Number(m[1])!==2||Number(m[3])<=3);};
const empty=(status,held=false)=>({status,secondsUntilWindow:null,slot:null,opensAtScoreboardSeconds:null,triggerKind:null,held});
export function broadcastTimingProjection(g){
  if(!Number.isInteger(g.breakSeconds)||g.breakSeconds<0)throw new Error('BLOCKED_BREAK_SECONDS');
  const terminal=finalish.has(g.lifecycle)||finalOriginEdit(g),upcoming=g.lifecycle==='UNLAUNCHED',freeze=terminal||g.operatorPaused||g.delayed||g.editing||g.lifecycle==='DELAY'||g.lifecycle==='EDIT';
  if(!upcoming&&!terminal&&g.breakSeconds>0&&(typeof g.breakLabel!=='string'||!g.breakLabel.trim()))throw new Error('BLOCKED_BREAK_LABEL');
  const breakReadout={status:upcoming||terminal?'NOT_APPLICABLE':g.breakSeconds>0?'ACTIVE':'NO_ACTIVE_BREAK',remainingSeconds:!upcoming&&!terminal&&g.breakSeconds>0?g.breakSeconds:null,
    label:!upcoming&&!terminal&&g.breakSeconds>0?g.breakLabel:null,held:Boolean(freeze)};
  if(upcoming||terminal||g.overtime)return {nextTvTimeout:empty('NOT_APPLICABLE',Boolean(freeze)),tvReturnBreakCountdown:breakReadout};
  if(!usesPostseasonTiming(g)||!Number.isInteger(g.quarter)||g.quarter<1||g.quarter>4||![600,900].includes(g.quarterLengthSeconds)||!Number.isInteger(g.scoreboardSeconds)||g.scoreboardSeconds<0||g.scoreboardSeconds>g.quarterLengthSeconds||!Array.isArray(g.tvBreaksTaken)||!g.tvBreaksTaken.every(validSlot))throw new Error('BLOCKED_TV_TIMING_STATE');
  const held=Boolean(freeze||g.gameClockStatus!=='RUNNING'||g.breakSeconds>0),now=g.scoreboardSeconds;
  if(!now)return {nextTvTimeout:empty('NOT_APPLICABLE',held),tvReturnBreakCountdown:breakReadout};
  const q={quarter:g.quarter,quarterLengthSeconds:g.quarterLengthSeconds,scoreboardSeconds:now,tvBreaksTaken:[...g.tvBreaksTaken],breakSeconds:0};
  const lookup=clock=>nextPostseasonBreak({...q,scoreboardSeconds:clock},'CHANGE_OF_POSSESSION');
  let candidate=null;
  // Search current or future scoreboard eligibility only; no engine writes or play generation.
  for(let clock=now;clock>0;clock--){const slot=lookup(clock);if(slot){let opens=clock;while(opens<g.quarterLengthSeconds&&lookup(opens+1)===slot)opens++;candidate={status:now<=opens?'ELIGIBLE_WAITING':'COUNTDOWN',secondsUntilWindow:Math.max(0,now-opens),slot,opensAtScoreboardSeconds:opens,triggerKind:'COMMERCIAL_WINDOW',held};break;}}
  if(hasTwoMinuteTimeout(q)){
    const two={status:now<=120?'TWO_MINUTE_DUE':'COUNTDOWN',secondsUntilWindow:Math.max(0,now-120),slot:'Q'+g.quarter+'-TWO-MINUTE',opensAtScoreboardSeconds:120,triggerKind:'TWO_MINUTE_TIMEOUT',held};
    if(now<=120||!candidate||two.secondsUntilWindow<candidate.secondsUntilWindow)candidate=two;
  }
  return {nextTvTimeout:candidate??empty('NOT_APPLICABLE',held),tvReturnBreakCountdown:breakReadout};
}
