// Static design fixture only. No requests, credentials, authoritative commands or simulation.
document.querySelectorAll('.turf').forEach(el=>{
 for(let i=0;i<=10;i++){const d=document.createElement('span');d.className='yard-line';d.style.left=i*10+'%';el.append(d);if(i>0&&i<10){for(const bottom of [false,true]){const n=document.createElement('span');n.className='yard-label'+(bottom?' bottom':'');n.style.left=i*10+'%';n.textContent=10*Math.min(i,10-i);el.append(n)}}}
 for(const c of ['hashes','hashes lower','scrimmage','gain','ball','field-callout']){const d=document.createElement('span');d.className=c;if(c==='field-callout')d.textContent='OPP 37';el.append(d)}
});
function paint(canvas){
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=window.devicePixelRatio||1;canvas.width=r.width*dpr;canvas.height=r.height*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
 const w=r.width,h=r.height, left=30,right=w-8,top=9,bottom=h-22;const x=t=>left+(right-left)*t;const y=p=>top+(bottom-top)*(1-p);
 ctx.font='10px Arial';ctx.fillStyle='#6e7a8a';ctx.strokeStyle='#dce4ea';ctx.lineWidth=1;
 for(const p of [0,.25,.5,.75,1]){ctx.beginPath();ctx.moveTo(left,y(p));ctx.lineTo(right,y(p));ctx.stroke();ctx.fillText(Math.round(p*100)+'%',0,y(p)+3)}
 for(const [i,s] of ['Q1','Q2','Q3','Q4'].entries()){ctx.fillText(s,x(i/4+.02),h-5)}
 const points=[.53,.50,.57,.44,.42,.46,.58,.63,.67,.54,.61,.56,.52,.49,.55,.66,.61,.63,.64];
 ctx.beginPath();ctx.moveTo(x(0),y(.5));points.forEach((p,i)=>ctx.lineTo(x(i/(points.length-1)*.84),y(p)));ctx.lineTo(x(.84),y(.5));ctx.closePath();ctx.fillStyle='#1c589119';ctx.fill();
 ctx.beginPath();points.forEach((p,i)=>{const xx=x(i/(points.length-1)*.84);i?ctx.lineTo(xx,y(p)):ctx.moveTo(xx,y(p))});ctx.strokeStyle='#1c5891';ctx.lineWidth=2.2;ctx.stroke();ctx.beginPath();ctx.arc(x(.84),y(.64),4,0,2*Math.PI);ctx.fillStyle='#1c5891';ctx.fill();
}
const draw=()=>document.querySelectorAll('canvas.chart').forEach(paint);addEventListener('resize',draw);draw();
document.querySelectorAll('.tab-strip .tab').forEach(t=>t.addEventListener('click',()=>{document.querySelectorAll('.tab-strip .tab').forEach(b=>b.classList.remove('active'));t.classList.add('active')}));
