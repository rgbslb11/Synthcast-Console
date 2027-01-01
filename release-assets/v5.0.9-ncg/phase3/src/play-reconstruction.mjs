// NCG server-side, pure read-only illustrative projection. No gameplay imports or RNG.
import {createHash} from 'node:crypto';
import {fieldChart} from './field-chart.mjs';
export const RECONSTRUCTION_VERSION='GC-NCG-RECONSTRUCTION-1';
const RELEASE='5.0.9_NCG';
const digest=x=>createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex');
const int=(v,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const str=v=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
const requireEvidence=(ok,why)=>{if(!ok)throw new Error('BLOCKED_RECONSTRUCTION: '+why)};
const bounded=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const CATEGORIES=new Set(['RUN','FUMBLE_LOST','SACK','KNEEL','COMPLETE','INCOMPLETE','INTERCEPTION','PUNT','FIELD_GOAL','EXTRA_POINT','TWO_POINT_TRY']);
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v;}
function chooseIndex(key,purpose,count){requireEvidence(int(count,1),'empty choice');const h=digest([...key,purpose]);return Number.parseInt(h.slice(0,8),16)%count;}
function validateEnvelope(env){
  requireEvidence(env?.committed===true&&env.releaseId===RELEASE,'trusted commit and release required');
  requireEvidence(['sessionId','gameId','runId'].every(k=>str(env[k]))&&int(env.sourceRevision,1)&&int(env.frameSequence,1),'source identity');
  const f=env.frame,e=f?.evidence;
  requireEvidence(f?.kind==='PLAY'&&int(f.sourceHistoryIndex,0)&&int(f.sourceGl,0)&&e&&f.sourceGl===e.gl,'resolved play source');
  requireEvidence([0,1].includes(e.team)&&typeof e.period==='string'&&/^(?:[1-4]|OT|(?:[2-9]|[1-9][0-9]+)OT)$/.test(e.period)&&int(e.clock,0,900),'team/period/clock');
  requireEvidence((e.ruling===null||str(e.ruling))&&CATEGORIES.has(e.category)&&str(e.description)&&int(e.preSpot,1,99)&&int(e.down,1,4)&&int(e.distance,1,99)&&int(e.rawYards,-100,100),'normalized play');
  requireEvidence(e.endpoint===null||int(e.endpoint,0,100),'endpoint');
  requireEvidence(e.creditedYards===null||int(e.creditedYards,-100,100),'gain');
  requireEvidence(e.endpoint===null||e.creditedYards===e.endpoint-e.preSpot,'inconsistent gain/endpoint');
  requireEvidence([null,'IN_BOUNDS','OUT_OF_BOUNDS'].includes(e.bounds)&&[0,1].includes(e.postPossession)&&int(e.postOwnSpot,1,99),'bounds/post state');
  requireEvidence(['giveaway','defensiveScore','offensiveScore','tod','scrimmage','conversion'].every(k=>typeof e[k]==='boolean')&&[null,'EXTRA_POINT','TWO_POINT_TRY'].includes(e.tryKind),'normalized flags');
  requireEvidence(int(e.points,0,7)&&((e.points===0&&e.scoringTeam===null)||(e.points>0&&[0,1].includes(e.scoringTeam))),'scoring team');
  requireEvidence(e.offensiveScore===(e.points>0&&e.scoringTeam===e.team)&&e.defensiveScore===(e.points>0&&e.scoringTeam!==e.team),'scoring flags');
  requireEvidence(!e.period.includes('OT')||e.clock===0,'OT clock must be untimed');
  requireEvidence(['preResolutionScore','scoreAfter'].every(k=>Array.isArray(e[k])&&e[k].length===2&&e[k].every(v=>int(v,0))),'score evidence');
  for(let i=0;i<2;i++)requireEvidence(e.scoreAfter[i]-e.preResolutionScore[i]===(e.scoringTeam===i?e.points:0),'score delta');
  return {f,e};
}
function geometry(c,family,finishSide){
  requireEvidence(bounded(c.preX,0,100)&&bounded(c.endX,0,100),'chart position');
  const dir=c.team===0?1:-1;
  const lane=family.lane==='LEFT'?-.25:family.lane==='RIGHT'?.25:0;
  const laneY=.5+dir*lane;
  let endY=laneY;
  if(family.finish==='OUT_OF_BOUNDS'){
    requireEvidence(family.possibleFinishSides.includes(finishSide),'unsupported finish side');
    endY=finishSide==='LEFT_SIDELINE'? .5-dir*.5 : .5+dir*.5;
  }else requireEvidence(finishSide===null&&family.finish==='IN_BOUNDS','invalid in-bounds finish');
  const bend=family.depth==='SHALLOW'?.30:family.depth==='DEEP'?.76:.50;
  // y-control is a schematic curved path, not a catch or actual coordinate.
  // Use distinct controls for center run/pass even when a terminal coordinate is central.
  const controlY=family.kind==='PASS'&&lane===0? .5+dir*(family.depth==='DEEP'?.055:-.055):laneY;
  return {start:{x:c.preX,y:.5},control:{x:c.preX+(c.endX-c.preX)*bend,y:controlY},end:{x:c.endX,y:endY},coordinateType:'SCHEMATIC'};
}
function name(f){return ['Shotgun example',f.kind==='RUN'?'run':'pass concept',f.depth?.toLowerCase(),f.lane.toLowerCase()].filter(Boolean).join(' · ');}
function makeFamily(c,family,i){
  const sides=family.finish==='OUT_OF_BOUNDS'?family.possibleFinishSides:[null];
  return {familyId:'F'+(i+1),...structuredClone(family),description:name(family),
    variants:sides.map((finishSide,j)=>({variantId:'F'+(i+1)+'-V'+(j+1),finishSide,geometry:geometry(c,family,finishSide)}))};
}
export function projectPlayReconstruction(env){
  const {f,e}=validateEnvelope(env);
  const chart=fieldChart(e),c=chart.confirmed;
  // Only allowlisted normalized fields; never copy raw engine object, seed, pending play or authorization details.
  const confirmed={...c,category:e.category,ruling:e.ruling??null,down:e.down,distance:e.distance,points:e.points,scoringTeam:e.scoringTeam,preResolutionScore:[...e.preResolutionScore],scoreAfter:[...e.scoreAfter]};
  const key=[RECONSTRUCTION_VERSION,RELEASE,env.sessionId,env.gameId,env.runId,f.sourceHistoryIndex];
  const alternatives=chart.possibilities.map((p,i)=>makeFamily(c,p,i));
  const evidenceDigest=digest(canonical({confirmed,alternatives}));
  let selected=null;
  if(alternatives.length){
    const family=alternatives[chooseIndex(key,'family',alternatives.length)];
    const variant=family.variants[chooseIndex(key,'finish-side',family.variants.length)];
    selected={familyId:family.familyId,variantId:variant.variantId,formation:family.formation,kind:family.kind,lane:family.lane,depth:family.depth??null,finish:family.finish,finishSide:variant.finishSide,geometry:structuredClone(variant.geometry),
      classification:'ILLUSTRATIVE_NOT_OBSERVED',narration:family.description+(variant.finishSide?' · illustrated '+variant.finishSide.toLowerCase().replaceAll('_',' '):'')};
  }
  return {version:RECONSTRUCTION_VERSION,source:{releaseId:RELEASE,sessionId:env.sessionId,gameId:env.gameId,runId:env.runId,sourceHistoryIndex:f.sourceHistoryIndex,sourceGl:f.sourceGl,frameSequence:env.frameSequence,sourceRevision:env.sourceRevision,evidenceDigest,annotationId:digest([...key,'annotation'])},
    confirmed,annotation:{status:selected?'ILLUSTRATIVE':'CONFIRMED_ONLY',selected,alternatives,notice:selected?'Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged.':'No supported illustrative route; showing confirmed outcome only.'}};
}
