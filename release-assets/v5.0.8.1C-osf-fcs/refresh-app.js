let detailRequest;
let detailSelection;
let lastDetailKey;

function renderRefresh() {
  const focus = document.activeElement?.id;
  const scroll = window.scrollY;
  const wpOpen = $('.wp-options')?.open;
  render();
  if (focus) document.getElementById(focus)?.focus({preventScroll:true});
  if (wpOpen && $('.wp-options')) $('.wp-options').open = true;
  window.scrollTo(0, scroll);
}

async function refresh() {
  if (!publicView && (!state.token || Date.now() >= state.expiresAt)) {
    if (state.busy) return;
    resetConnection();
    state.token = '';
    state.games = [];
    state.connection = 'Authentication required · sign in to OSF-FCS Round 1';
    render();
    return;
  }
  if (state.busy || Date.now() < state.retryAt) return;
  const generation = state.generation;
  controller = new AbortController();
  state.busy = true;
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]);
    const board = await request(publicView ? 'public_board' : 'board', {signal});
    if (generation !== state.generation) return;
    validateBoard(board, state.session, state.stateVersion);
    state.games = board.games;
    state.masterZulu = board.masterZulu;
    state.boardCommittedAt = board.committedAt;
    state.stateVersion = board.stateVersion;
    state.connection = boardConnection(board, Date.now());
  } catch (error) {
    if (generation !== state.generation) return;
    if (error.message === 'AUTHENTICATION_REQUIRED' || error.message === 'CHAIRMAN_FORBIDDEN') {
      resetConnection();
      state.token = '';
      state.games = [];
      $('#settings').hidden = false;
    }
    state.connection = state.games.length ? 'Stale · reconnecting to the last committed board' : error.message;
    return;
  } finally {
    if (generation === state.generation || !publicView && !state.token) {
      state.busy = false;
      renderRefresh();
    }
  }
  void refreshDetail();
}

async function refreshDetail() {
  const game = selected();
  if (!game || !state.token || !gameById(game)) {
    detailRequest?.abort();
    return;
  }
  const includeHistory = state.tab === 'plays';
  const selection = JSON.stringify([game, includeHistory, state.generation]);
  const key = JSON.stringify([selection, state.stateVersion]);
  if (key === lastDetailKey || detailRequest && detailSelection === selection) return;
  detailRequest?.abort();
  const request = new AbortController();
  detailRequest = request;
  detailSelection = selection;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(9000)]);
  const stillSelected = () => !request.signal.aborted && selected() === game && detailRequest === request;
  const wp = readWp({session:state.session,game,token:state.token,signal}).then(value=>({value}), error=>({error}));
  try {
    const data = await readDetails({session:state.session,game,token:state.token,includeHistory,signal});
    if (!stillSelected()) return;
    if (state.data.get(game)?.runId !== data.runId) {
      state.historical = null;
      state.drive = 'all';
    }
    state.data.set(game, data);
    state.errors.delete(game);
    renderRefresh();
    const result = await wp;
    if (!stillSelected()) return;
    if (result.error) {
      state.wp.delete(game);
      state.wpErrors.set(game, result.error.message);
    } else {
      state.wp.set(game, result.value);
      state.wpErrors.delete(game);
      lastDetailKey = key;
    }
  } catch (error) {
    if (!stillSelected()) return;
    state.data.delete(game);
    state.wp.delete(game);
    state.errors.set(game, error.message);
  } finally {
    if (detailRequest === request) {
      detailRequest = null;
      if (!request.signal.aborted && selected() === game) renderRefresh();
    }
  }
}
