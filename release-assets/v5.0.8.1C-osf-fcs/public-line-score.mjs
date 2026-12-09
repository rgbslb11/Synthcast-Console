const regulation = ['1', '2', '3', '4'];
const overtime = /^(?:OT|[2-9]OT|[1-9][0-9]+OT)$/;
const periodNumber = period => period === 'OT' ? 5 : overtime.test(period) ? 4 + Number.parseInt(period, 10) : Number(period);
const isScore = value => Number.isSafeInteger(value) && value >= 0;

export function publicLineScore(game, teamName, escape, expanded) {
  if (game.lifecycle === 'UNLAUNCHED') return '';
  const scores = game.lineScore;
  const periods = regulation.concat(Object.keys(scores ?? {}).filter(key => overtime.test(key))
    .sort((a, b) => periodNumber(a) - periodNumber(b)));
  const finished = ['FINAL_PENDING', 'LOCKED', 'READY', 'FINAL'].includes(game.lifecycle);
  const current = periodNumber(game.period);
  const cell = (period, side) => {
    const value = scores[period]?.[side];
    return isScore(value) && (finished || periodNumber(period) <= current || value > 0) ? value : '—';
  };
  const headings = periods.map(period => `<th scope="col">${overtime.test(period) ? period : 'Q' + period}</th>`).join('');
  const rows = scores ? [0, 1].map(side => `<tr><th scope="row">${escape(teamName(side))}</th>${periods.map(period => `<td>${cell(period, side)}</td>`).join('')}<td><strong>${isScore(game.score?.[side]) ? game.score[side] : '—'}</strong></td></tr>`).join('') : '';
  return `<details data-card-details="${escape(game.id)}"${expanded ? ' open' : ''}>
    <summary>Score by quarter</summary>
    ${scores ? `<div class="table-wrap"><table class="line-score" aria-label="Score by quarter"><thead><tr><th scope="col">Team</th>${headings}<th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>Quarter scores unavailable</p>'}
  </details>`;
}
