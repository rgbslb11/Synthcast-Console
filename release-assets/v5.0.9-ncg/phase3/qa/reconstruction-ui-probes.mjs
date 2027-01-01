// Node-only browser-script interaction harness. This is not a real browser or visual rendering test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import fixtures from '../design/reconstruction-fixture.mjs';
const html=readFileSync(new URL('../design/play-reconstruction-review.html',import.meta.url),'utf8');
const identifiers=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(identifiers.length,new Set(identifiers).size);
const calls={quad:0,lines:0,stroke:0};
class Element{
 constructor(tag){this.tag=tag;this.textContent='';this.children=[];this.dataset={};this.attributes={};this.listeners={};this.hidden=false;this.value='';this.clientWidth=900;this.clientHeight=310;}
 append(...xs){this.children.push(...xs)}
 replaceChildren(...xs){this.children=[...xs]}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,f){this.listeners[k]=f}
 fire(k){this.listeners[k]?.()}
 getContext(){return new Proxy({}, {get(_,p){return (...args)=>{if(p==='quadraticCurveTo')calls.quad++;if(p==='lineTo')calls.lines++;if(p==='stroke')calls.stroke++;if(['moveTo','lineTo','quadraticCurveTo','arc','fillRect'].includes(p))for(const n of args)assert(Number.isFinite(n));}}});}
}
const els=Object.fromEntries(identifiers.map(id=>[id,new Element(id)]));
const buttons=['LIVE','ANALYSIS'].map(mode=>{const e=new Element('button');e.dataset.mode=mode;return e});
globalThis.document={getElementById:id=>els[id],querySelectorAll:q=>q==='[data-mode]'?buttons:[],createElement:tag=>new Element(tag)};
globalThis.window={addEventListener(){}};globalThis.devicePixelRatio=2;
let script=html.split('<script type="module">')[1].split('</script>')[0];
script=script.replace("'./reconstruction-fixture.mjs'",JSON.stringify(new URL('../design/reconstruction-fixture.mjs',import.meta.url).href)).replace("'../src/reconstruction-view.mjs'",JSON.stringify(new URL('../src/reconstruction-view.mjs',import.meta.url).href));
await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
assert.equal(els['play-select'].children.length,12);
let tests=0;
for(const [i,row] of fixtures.entries()){
 const p=row.projection,expected=p.annotation.selected?1:0,all=p.annotation.alternatives.reduce((n,f)=>n+f.variants.length,0);
 calls.quad=0;els['play-select'].value=String(i);els['play-select'].fire('change');assert.equal(els['source-result'].textContent,p.confirmed.description);
 assert.equal(calls.quad,expected);assert.equal(els['alternatives-panel'].hidden,true);assert.equal(els.facts.children.length,6);
 const label=els['annotation-detail'].textContent;calls.quad=0;buttons[1].fire('click');
 assert.equal(calls.quad,all);assert.equal(els['alternatives-panel'].hidden,false);assert.equal(els['annotation-detail'].textContent,label);
 assert.equal(els['path-count'].textContent,p.annotation.alternatives.length+' families · '+all+' paths');assert.equal(buttons[1].attributes['aria-pressed'],'true');
 calls.quad=0;buttons[0].fire('click');assert.equal(calls.quad,expected);assert.equal(els['annotation-detail'].textContent,label);assert.equal(buttons[0].attributes['aria-pressed'],'true');
 tests++;
}
// Fail closed: clearing old visible play instead of leaving stale chart on bad local fixture selection.
els['play-select'].value='999';calls.quad=0;els['play-select'].fire('change');assert.match(els['source-result'].textContent,/BLOCKED/);assert.equal(els.facts.children.length,0);assert.equal(calls.quad,0);
console.log(JSON.stringify({scope:'Node DOM/canvas-stub interaction check only; no browser rendering, mobile or live API test.',fixtures:tests,modeTransitions:tests*2,invalidSelectionCleared:true,uniqueIds:identifiers.length,status:'PASS'},null,2));
