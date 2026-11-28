const overtimeRulings = new Set([
  'PLAY', 'FIELD_GOAL', 'EXTRA_POINT', 'TWO_POINT_TRY', 'TURNOVER',
  'DEFENSIVE_TOUCHDOWN', 'SAFETY', 'TOUCHDOWN', 'TURNOVER_ON_DOWNS',
]);

export const isOvertime = period => /^(?:OT|(?:[2-9]|[1-9]\d+)OT)$/.test(String(period));

export function isOvertimeTimeout(event) {
  return isOvertime(event.period) && event.ruling === 'TEAM_TIMEOUT' &&
    [0, 1].includes(event.team) && event.clock === 0 && Number.isFinite(event.gl) && event.gl >= 0;
}

export function overtimeSnap(event) {
  if (!isOvertime(event.period)) return null;
  if (event.clock !== 0 || ![1, 2].includes(event.overtimeSeries) || !overtimeRulings.has(event.ruling)) {
    throw Error('INVALID_OVERTIME_SNAP');
  }
  if (event.adjudicated.points > 0 && ![0, 1].includes(event.scoringTeam)) {
    throw Error('INVALID_OVERTIME_SCORING_TEAM');
  }
  const isTry = ['EXTRA_POINT', 'TWO_POINT_TRY'].includes(event.ruling);
  const stripped = event.desc.replace(/^(?:TURNOVER|DEFENSIVE TOUCHDOWN|SAFETY|TOUCHDOWN|TURNOVER ON DOWNS) · /, '');
  return {
    isTry,
    category: isTry ? event.ruling : null,
    description: isTry ? event.desc : stripped,
    touchdown: event.ruling === 'TOUCHDOWN',
    isTurnover: ['TURNOVER', 'DEFENSIVE_TOUCHDOWN'].includes(event.ruling),
    // A resolved series can leave the state at the next offense's starting spot.
    scrimmageYards: Math.max(-event.preSnap.fieldPos, Math.min(100 - event.preSnap.fieldPos, event.yards)),
  };
}
