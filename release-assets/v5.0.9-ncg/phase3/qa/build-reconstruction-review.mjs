import {writeFileSync} from 'node:fs';
import {playEvidence} from '../src/play-evidence.mjs';
import {projectPlayReconstruction} from '../src/play-reconstruction.mjs';
const score=[14,14];
function record({team=0,spot=30,yards=8,desc,clock=402,down=2,distance=7,period='4',postOwn=spot+yards,postPossession=team,points=0,scoringTeam,ruling,postScore=score,overtimeSeries}){
  return {team,period,clock,gl:8000,desc,yards,preSnap:{fieldPos:spot,down,distance},adjudicated:{fieldPos:postOwn,possession:postPossession,down:1,distance:10,points},score:postScore,...(scoringTeam===undefined?{}:{scoringTeam}),...(ruling?{ruling}:{}),...(overtimeSeries?{overtimeSeries}:{})};
}
const samples=[
 ['Run +8 | in bounds',record({desc:'Run for 8 yards in bounds'})],
 ['Run +8 | out of bounds',record({desc:'Run for 8 yards out of bounds'})],
 ['Pass +23 | in bounds',record({yards:23,desc:'Pass complete for 23 yards in bounds'})],
 ['Pass +23 | out of bounds',record({team:1,yards:23,desc:'Pass complete for 23 yards out of bounds'})],
 ['Run −4 | loss',record({yards:-4,desc:'Run for -4 yards in bounds'})],
 ['Run 0 | no gain',record({yards:0,desc:'Run for 0 yards in bounds'})],
 ['Incomplete pass',record({yards:0,desc:'Incomplete pass'})],
 ['Sack −7',record({yards:-7,desc:'Sack for 7-yard loss'})],
 ['Interception',record({yards:0,desc:'Pass intercepted',postPossession:1,postOwn:70})],
 ['Field goal | good',record({spot:70,yards:0,desc:'47-yard field goal GOOD',postPossession:1,postOwn:25,points:3,postScore:[17,14]})],
 ['Run | goal-line score',record({spot:96,yards:8,desc:'TOUCHDOWN · Run for 8 yards in bounds',postPossession:1,postOwn:25,points:7,postScore:[21,14]})],
 ['OT two-point try',record({spot:97,yards:3,period:'2OT',clock:0,desc:'Two-point try · Run for 3 yards in bounds · GOOD',postPossession:1,postOwn:75,points:2,scoringTeam:0,postScore:[16,14],ruling:'TWO_POINT_TRY',overtimeSeries:1})],
];
const fixtures=samples.map(([label,raw],i)=>({label,projection:projectPlayReconstruction({releaseId:'5.0.9_NCG',sessionId:'qa-review',gameId:'NCG-QA-RECONSTRUCTION',runId:'qa-fixture-run',committed:true,sourceRevision:i+1,frameSequence:i+1,frame:{kind:'PLAY',sourceHistoryIndex:i,sourceGl:raw.gl,evidence:playEvidence(raw,score)}})}));
writeFileSync(new URL('../design/reconstruction-fixture.mjs',import.meta.url),'// Generated fictional committed-envelope fixtures. No live game or actual route.\nexport default '+JSON.stringify(fixtures,null,2)+';\n');
console.log(JSON.stringify(fixtures.map(f=>({label:f.label,status:f.projection.annotation.status,example:f.projection.annotation.selected?.narration??null, families:f.projection.annotation.alternatives.length})),null,2));
