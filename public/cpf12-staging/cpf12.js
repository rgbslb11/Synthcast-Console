(() => {
  const panel = document.getElementById('cpfAdvancement');
  const renderBoard = render;
  const bracketHeading = document.createElement('h2');
  bracketHeading.textContent = 'Round 1 advancement';
  render = function (...args) {
    renderBoard(...args);
    if (publicView) return;
    const displayed = args[1] ?? state;
    panel.replaceChildren(bracketHeading);
    panel.hidden = !displayed.length;
    for (const target of displayed.filter(g => g.sourceGameId)) {
      const row = document.createElement('article');
      const label = document.createElement('div');
      const preview = target.advancementPreview;
      const opponent = target.home.name;
      const title = document.createElement('strong');
      title.textContent = target.id + ' · at ' + opponent;
      const detail = document.createElement('p');
      detail.textContent = target.advancement ? target.away.name + ' advanced from ' + target.sourceGameId
        : preview ? '(No. ' + preview.seed + ') ' + preview.name + ' · TEAM / OFF / DEF ' +
          [preview.ratings.overall, preview.ratings.offense, preview.ratings.defense].join(' / ')
        : 'Awaiting accepted final from ' + target.sourceGameId;
      label.append(title,detail);
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'primary';
      action.textContent = target.advancement ? 'Advanced' : 'Confirm Advancement';
      action.disabled = !preview;
      action.onclick = () => {
        if (action.disabled || !preview) return;
        action.disabled = true;
        void cmd(target.id,'advance_play_in',{confirmed:true,sourceRunId:preview.sourceRunId,
          winnerCode:preview.code,score:preview.score}).finally(() => {
            if (action.isConnected) action.disabled = false;
        });
      };
      row.append(label,action);
      panel.append(row);
    }
    for (const target of displayed.filter(g => g.sourceGameId && !g.advancement)) {
      const card = [...document.querySelectorAll('#grid .card')].find(card => card.id === 'card-' + target.id || card.dataset.game === target.id);
      for (const button of card?.querySelectorAll('button') ?? []) {
        if (button.textContent.trim().toUpperCase() === 'LAUNCH') button.disabled = true;
      }
    }
  };
  if (!publicView) render();
})();
