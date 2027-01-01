// NCG read-only evidence adapter. Never reads a pending play or RNG.
const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const team=v=>v===0||v===1;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const period=v=>typeof v==='string'&&/^(?:[1-4]|OT|(?:[2-9]|[1-9][0-9]+)OT)$/.test(v);
const assert=(v,msg)=>{if(!v)throw new Error('BLOCKED_PLAY_EVIDENCE: '+msg);};
export function isResolved(r){return r?.preSnap!=null&&r?.adjudicated!=null;}
export function playEvidence(r, beforeScore){
  assert(isResolved(r),'missing resolved endpoints');
  assert(team(r.team)&&period(r.period)&&whole(r.clock,0,900)&&whole(r.gl,0,Number.MAX_SAFE_INTEGER),'identity/clock');
  assert(Array.isArray(beforeScore)&&beforeScore.length===2&&beforeScore.every(v=>whole(v,0,Number.MAX_SAFE_INTEGER)),'pre-resolution score');
  assert(Array.isArray(r.score)&&r.score.length===2&&r.score.every(v=>whole(v,0,Number.MAX_SAFE_INTEGER)),'post-resolution score');
  let x=r.preSnap.fieldPos, down=r.preSnap.down, distance=r.preSnap.distance, y=r.yards;
  assert(whole(x,1,99)&&whole(down,1,4)&&whole(distance,1,99)&&whole(y,-100,100),'spot/down/distance/yards');
  assert(team(r.adjudicated.possession)&&whole(r.adjudicated.fieldPos,1,99),'post field evidence');
  const points=r.adjudicated.points, ot=r.period.includes('OT');
  if(ot)assert(r.clock===0&&whole(r.overtimeSeries,1,2),'OT clock/series');
  assert(whole(points,0,7)&&typeof r.desc==='string','points/description');
  const d=r.originalDescription??r.desc;
  // The source may prefix a ruling; classify the embedded original description only.
  const txt=d.replace(/^(?:TOUCHDOWN|SAFETY|TURNOVER ON DOWNS|TURNOVER|DEFENSIVE TOUCHDOWN|PUNT TOUCHBACK) · /i,'');
  const tryKind=r.ruling==='EXTRA_POINT'?'EXTRA_POINT':r.ruling==='TWO_POINT_TRY'?'TWO_POINT_TRY':null;
  let category=tryKind;
  if(!category){
    if(/^Run for -?\d+ yards(?: in bounds| out of bounds)$/.test(txt)) category='RUN';
    else if(/^Run · fumble lost$/.test(txt)) category='FUMBLE_LOST';
    else if(/^Pass complete for \d+ yards(?: in bounds| out of bounds)$/.test(txt)) category='COMPLETE';
    else if(/^Incomplete pass$/.test(txt)) category='INCOMPLETE';
    else if(/^Pass intercepted$/.test(txt)) category='INTERCEPTION';
    else if(/^Sack for \d+-yard loss$/.test(txt)) category='SACK';
    else if(/^Quarterback kneel$/.test(txt)) category='KNEEL';
    else if(/^\d+-yard field goal (?:GOOD|NO GOOD)$/.test(txt)) category='FIELD_GOAL';
    else if(/^Punt · \d+ net yards$/.test(txt)) category='PUNT';
  }
  assert(category,'unrecognized resolved description: '+r.desc);
  const scrimmage=['RUN','FUMBLE_LOST','COMPLETE','INCOMPLETE','INTERCEPTION','SACK','KNEEL'].includes(category);
  const giveaway=category==='FUMBLE_LOST'||category==='INTERCEPTION'||r.ruling==='TURNOVER';
  const tod=r.ruling==='TURNOVER_ON_DOWNS';
  const scoringTeam=points?(team(r.scoringTeam)?r.scoringTeam:(!ot&&points!==2?r.team:null)):null;
  assert(points===0||team(scoringTeam),'missing scoring team');
  for(let i=0;i<2;i++)assert(r.score[i]-beforeScore[i]===(scoringTeam===i?points:0),'score mismatch');
  const offensiveScore=points>0&&scoringTeam===r.team, defensiveScore=points>0&&scoringTeam!==r.team;
  let endpoint=null,creditedYards=null;
  if(scrimmage&&!giveaway&&['RUN','COMPLETE','SACK','KNEEL','INCOMPLETE'].includes(category)){
    if(category==='INCOMPLETE')endpoint=x;
    else if(r.ruling==='SAFETY')endpoint=0;
    else if(offensiveScore)endpoint=100;
    else endpoint=clamp(x+y,1,99);
    // Regular football state after a normal play must agree; an OT series reset/TD/safety
    // may replace the recorded post spot and must not be used as the physical endpoint.
    if(!ot&&points===0){
      const observed=r.adjudicated.possession===r.team?r.adjudicated.fieldPos:100-r.adjudicated.fieldPos;
      assert(observed===endpoint,'regulation endpoint mismatch');
    }
    creditedYards=endpoint-x;
  }
  // Turnovers intentionally omit unverified movement / return path; credited INT = zero.
  if(category==='INTERCEPTION')creditedYards=0;
  const bounds=/ out of bounds(?:$| ·)/.test(d)?'OUT_OF_BOUNDS':/ in bounds(?:$| ·)/.test(d)?'IN_BOUNDS':null;
  const conversion=scrimmage&&!giveaway&&!tod&&!defensiveScore&&(offensiveScore||(creditedYards!==null&&creditedYards>=distance));
  return {team:r.team,period:r.period,clock:r.clock,gl:r.gl,description:r.desc,category,tryKind,scrimmage,giveaway,tod,points,scoringTeam,offensiveScore,defensiveScore,conversion,preSpot:x,down,distance,rawYards:y,creditedYards,endpoint,bounds,preResolutionScore:[...beforeScore],scoreAfter:[...r.score],postPossession:r.adjudicated.possession,postOwnSpot:r.adjudicated.fieldPos, ruling:r.ruling??null};
}
