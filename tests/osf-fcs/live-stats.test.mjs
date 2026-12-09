import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {gameLength,updateDrivePicker} from '../../release-assets/v5.0.8.1C-osf-fcs/live-stats-ui.mjs';

test('formats elapsed Game Length without changing minutes at hour boundaries', () => {
  assert.deepEqual([0,3599,3600,9034,90000,null].map(gameLength),
    ['00:00','00:59','01:00','02:30','25:00','Unavailable']);
});

test('a polling update leaves the focused picker and all its option nodes in place', () => {
  globalThis.Option = class { constructor(text,value) { Object.assign(this,{text,value}); } };
  try {
    const picker = {
      ownerDocument:{}, options:[],
      replaceChildren(...options) { this.options=options; },
    };
    const presentation = {};
    updateDrivePicker(picker,presentation,{drives:[['2','Drive 2']],selected:'2',visible:true});
    picker.ownerDocument.activeElement=picker;
    const {options} = picker;
    updateDrivePicker(picker,presentation,{drives:[['2','Drive 2'],['3','Drive 3']],selected:'2',visible:true});
    assert.equal(picker.options,options);
    assert.equal(picker.value,'2');
    picker.ownerDocument.activeElement=null;
    updateDrivePicker(picker,presentation,{drives:[['2','Drive 2'],['3','Drive 3']],selected:'2',visible:true});
    assert.equal(picker.options.length,3);
    assert.equal(picker.value,'2');
  } finally {
    delete globalThis.Option;
  }
});

test('detail timeout preserves the selected drive and last committed data, then polling recovers', async () => {
  const script = await readFile(new URL('../../release-assets/v5.0.8.1C-osf-fcs/live-stats-refresh.js',import.meta.url),'utf8');
  const state={session:'test',token:'operator',generation:1,tab:'plays',stateVersion:2,
    drive:'2',data:new Map([['game',{runId:'run',stateVersion:1}]]),errors:new Map(),wp:new Map()};
  let fail = true;
  const context = {state,AbortController,AbortSignal,selected:()=> 'game',gameById:()=>({runId:'run'}),
    readDetails:async()=> {
      if(fail) throw new DOMException('timed out','TimeoutError');
      return {runId:'run',stateVersion:2};
    },document:{},window:{scrollTo(){}},$:()=>null,render(){}};
  runInNewContext(script,context);
  await context.refreshDetail();
  assert.equal(state.drive,'2');
  assert.equal(state.data.get('game').stateVersion,1);
  assert.match(state.errors.get('game'),/last committed/);
  fail=false;
  await context.refreshDetail();
  assert.equal(state.drive,'2');
  assert.equal(state.data.get('game').stateVersion,2);
  assert.equal(state.errors.has('game'),false);
});
