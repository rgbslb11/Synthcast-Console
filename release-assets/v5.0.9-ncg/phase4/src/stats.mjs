 // Exact 27 legacy fields, separately tracked; explicit null / unavailable.
export const STAT_FIELDS=['totalPoints','pointsByQuarter','pointsByOvertime','timeOfPossession','offensiveSnaps','rushingAttempts','rushingYards','yardsPerRush','rushingTouchdowns','passingAttempts','completions','completionPercentage','passingYards','yardsPerCompletion','interceptionsThrown','totalOffense','yardsPerOffensivePlay','firstDowns','thirdDownAttempts','thirdDownConversionsPercentage','fourthDownAttempts','fourthDownConversionsPercentage','fumblesLost','turnovers','punts','netPuntYards','scoringSummary'];
const sum=(a,f)=>a.reduce((n,p)=>n+f(p),0),ratio=(n,d)=>d?n/d:null,available=value=>({status:value===null?'NO_DATA':'AVAILABLE',value}),blocked=()=>({status:'BLOCKED',value:null});
export function statRollup(g,plays,correction){
 return [0,1].map(t=>{
  const own=plays.filter(p=>p.team===t),scr=own.filter(p=>p.scrimmage),rush=scr.filter(p=>['RUN','FUMBLE_LOST','SACK','KNEEL'].includes(p.category)),pass=scr.filter(p=>['COMPLETE','INCOMPLETE','INTERCEPTION'].includes(p.category)),comp=pass.filter(p=>p.category==='COMPLETE'),punted=own.filter(p=>p.category==='PUNT');
  // Missing fumble movement and OT punt adjudication remain explicitly blocked.
  const ry=rush.some(p=>p.creditedYards===null)?null:sum(rush,p=>p.creditedYards),py=comp.some(p=>p.creditedYards===null)?null:sum(comp,p=>p.creditedYards),total=ry===null||py===null?null:ry+py;
  const thirds=scr.filter(p=>p.down===3),fourths=scr.filter(p=>p.down===4),conv=a=>({made:a.filter(p=>p.conversion).length,attempted:a.length,percentage:ratio(100*a.filter(p=>p.conversion).length,a.length)});
  const int=pass.filter(p=>p.category==='INTERCEPTION').length,fum=rush.filter(p=>p.category==='FUMBLE_LOST').length;
  const score=Object.values(g.scores).reduce((n,v)=>n+v[t],0),scoreEvents=plays.filter(p=>p.scoringTeam===t&&p.points>0).map(p=>({period:p.period,gl:p.gl,points:p.points,description:p.description,playSequence:p.seq}));
  const ptsMatch=sum(scoreEvents,p=>p.points)===score;
  const vals=[score,[1,2,3,4].map(q=>g.scores[q][t]),Object.entries(g.scores).filter(([k])=>k.includes('OT')).map(([period,v])=>({period,points:v[t]})),g.teamTopSeconds[t],scr.length,rush.length,ry,ry===null?null:ratio(ry,rush.length),rush.filter(p=>p.offensiveScore).length,pass.length,comp.length,ratio(comp.length*100,pass.length),py,py===null?null:ratio(py,comp.length),int,total,total===null?null:ratio(total,scr.length),scr.filter(p=>p.conversion).length,thirds.length,conv(thirds),fourths.length,conv(fourths),fum,int+fum,punted.length,punted.some(p=>p.period.includes('OT')||p.postPossession===t)?null:sum(punted,p=>100-p.postOwnSpot-p.preSpot),ptsMatch?scoreEvents:null];
  return Object.fromEntries(STAT_FIELDS.map((k,i)=>[k,i<3?available(vals[i]):correction?blocked():[6,7,12,13,15,16,25,26].includes(i)&&vals[i]===null&&([6,12,15,25,26].includes(i)||i===7&&ry===null||i===13&&py===null||i===16&&total===null)?blocked():available(vals[i])]));
 });
}
