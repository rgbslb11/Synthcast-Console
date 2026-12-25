import * as engine from '../../../v5.0.9/backend/runtime/engine.mjs';
import inputs from '../../inputs.json' with {type:'json'};
import {ACTIVE_GAME_IDS} from '../security/security-core.mjs';

export const DATA_VERSION = inputs.dataVersion;

function rating(team) {
  const {TEAM, OFF, DEF} = inputs.ratings[team];
  return {overall:TEAM, offense:OFF, defense:DEF};
}

export function initializeGameSlot(slot) {
  const game = engine.initialGame(slot);
  game.away.record = slot.awayRecord;
  game.home.record = slot.homeRecord;
  return {...game, awayPower:rating(slot.away), homePower:rating(slot.home),
    powerReady:true, powerSourceVersion:DATA_VERSION};
}

export function initializeBoard() {
  if(inputs.games.length!==ACTIVE_GAME_IDS.length||inputs.games.some((g,i)=>g.id!==ACTIVE_GAME_IDS[i])||Object.keys(inputs.ratings).length!==121)throw Error('BG approved input identity/count mismatch');
  return inputs.games.map(initializeGameSlot);
}
