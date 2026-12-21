import * as engine from '../../../v5.0.9/backend/runtime/engine.mjs';
import inputs from '../../inputs.json' with {type:'json'};

export const DATA_VERSION = inputs.dataVersion;

function rating(team) {
  const {TEAM, OFF, DEF} = inputs.ratings[team];
  return {overall:TEAM, offense:OFF, defense:DEF};
}

export function initializeBoard() {
  return inputs.games.map(slot => {
    const game = engine.initialGame(slot);
    game.away.record = slot.awayRecord;
    game.home.record = slot.homeRecord;
    return {...game, awaySeed:slot.awaySeed, homeSeed:slot.homeSeed, awayPower:rating(slot.away), homePower:rating(slot.home),
      powerReady:true, powerSourceVersion:DATA_VERSION};
  });
}
