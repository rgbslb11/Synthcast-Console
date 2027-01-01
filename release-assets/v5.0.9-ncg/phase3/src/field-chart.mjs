// A distinct confirmed layer and possible schematic alternatives, never a reconstructed play call.
const canonical=(team,x)=>team===0?x:100-x;
const L=['LEFT','CENTER','RIGHT'],P=['LEFT','MIDDLE','RIGHT'];
export function fieldChart(e){
  if(!e||![0,1].includes(e.team)||!Number.isFinite(e.preSpot)||e.preSpot<1||e.preSpot>99)throw new Error('BLOCKED_FIELD_EVIDENCE');
  const known=e.endpoint!==null&&Number.isFinite(e.endpoint);
  const confirmed={description:e.description,team:e.team,period:e.period,clock:e.clock,preSpot:e.preSpot,preX:canonical(e.team,e.preSpot),
    endpoint:known?e.endpoint:null,endX:known?canonical(e.team,e.endpoint):null,creditedYards:e.creditedYards,rawYards:e.rawYards,bounds:e.bounds,
    lineToGainX:canonical(e.team,Math.min(100,e.preSpot+e.distance)),postPossession:e.postPossession,postOwnSpot:e.postOwnSpot,
    formation:null,direction:null,airYards:null,catchSpot:null,finishMechanism:null};
  let possibilities=[];
  const chartable=known&&e.endpoint!==e.preSpot&&['RUN','COMPLETE'].includes(e.category)&&e.bounds!==null&&!e.giveaway&&!e.tryKind&&!e.defensiveScore;
  if(chartable&&e.category==='RUN'){
    possibilities=L.map(l=>({formation:'SHOTGUN_EXAMPLE',kind:'RUN',lane:l,finish:e.bounds,possibleFinishSides:e.bounds==='OUT_OF_BOUNDS'?['LEFT_SIDELINE','RIGHT_SIDELINE']:null,classification:'SCHEMATIC_NOT_OBSERVED'}));
  }else if(chartable&&e.category==='COMPLETE'){
    for(const depth of ['SHALLOW','DEEP'])for(const lane of P)possibilities.push({formation:'SHOTGUN_EXAMPLE',kind:'PASS',depth,lane,finish:e.bounds,
      // A shallow or middle target can finish at either sideline. Do not infer side from target lane.
      possibleFinishSides:e.bounds==='OUT_OF_BOUNDS'?['LEFT_SIDELINE','RIGHT_SIDELINE']:null,classification:'SCHEMATIC_NOT_OBSERVED'});
  }
  return {confirmed,possibilities,notice:'Formation, route, depth, catch location and lateral movement are schematic possibilities, not observed facts. No outcome probability or actual route is implied.'};
}
