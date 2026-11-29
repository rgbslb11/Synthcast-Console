const terminal = new Set(['FINAL_PENDING', 'LOCKED', 'READY', 'FINAL']);

export function boardLabel(game, formatPeriod, formatClock) {
  if (game.lifecycle === 'UNLAUNCHED') return 'UPCOMING';
  if (game.lifecycle === 'FINAL_PENDING') return 'FINAL · NOT ACCEPTED';
  if (terminal.has(game.lifecycle)) return 'FINAL';
  const period = formatPeriod(game.period);
  const onClock = String(game.period).endsWith('OT') ? period : period + ' ' + formatClock(game.clockSeconds);
  return game.activity === 'LIVE' || game.activity === 'OT' ? onClock : game.activity + ' · ' + onClock;
}

export function validateBoard(board, session, previousVersion) {
  if (board.sessionId !== session || !Array.isArray(board.games) || board.games.length !== 6 ||
      !Number.isSafeInteger(board.stateVersion) || !Number.isFinite(Date.parse(board.committedAt))) {
    throw Error('BOARD_CONTRACT_MISMATCH');
  }
  if (board.stateVersion < previousVersion) throw Error('BOARD_REVISION_REVERSED');
}

export function boardConnection(board, now) {
  const running = board.games.some(game => ['ACTIVE', 'EDIT', 'DELAY'].includes(game.lifecycle));
  if (running && now - Date.parse(board.committedAt) > 20000) return 'Stale · awaiting committed update';
  return 'Connected · OSF-FCS Round 1';
}
