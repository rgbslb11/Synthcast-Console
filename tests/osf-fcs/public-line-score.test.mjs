import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicLineScore} from '../../release-assets/v5.0.8.1C-osf-fcs/public-line-score.mjs';

const team = side => ['Toledo', 'Tarleton State'][side];
const game = {
  id:'FCS-2026-G0425', lifecycle:'ACTIVE', period:'2',
  score:[7,10], lineScore:{1:[7,3],2:[0,7],3:[0,0],4:[0,0]},
};

test('public line score opens inline and shows played quarters from committed scores', () => {
  const html = publicLineScore(game, team, String, true);
  assert.match(html, /data-card-details="FCS-2026-G0425" open/);
  assert.match(html, /Score by quarter/);
  assert.match(html, /Toledo<\/th><td>7<\/td><td>0<\/td><td>—<\/td><td>—<\/td><td><strong>7/);
  assert.match(html, /Tarleton State<\/th><td>3<\/td><td>7<\/td><td>—<\/td><td>—<\/td><td><strong>10/);
  assert.equal(publicLineScore({...game,lifecycle:'UNLAUNCHED'}, team, String, false), '');
  assert.match(publicLineScore({...game,lineScore:null}, team, String, false), /Quarter scores unavailable/);
});

test('final scores retain scoreless quarters and order OT periods numerically', () => {
  const html = publicLineScore({...game,lifecycle:'FINAL',
    lineScore:{...game.lineScore,0:[9,9],'10OT':[0,2],'2OT':[0,0],OT:[0,0]}}, team, String, false);
  assert.match(html, />OT<\/th><th scope="col">2OT<\/th><th scope="col">10OT</);
  assert.doesNotMatch(html, /Q0/);
  assert.match(html, /Toledo<\/th><td>7<\/td><td>0<\/td><td>0<\/td><td>0<\/td>/);
});
