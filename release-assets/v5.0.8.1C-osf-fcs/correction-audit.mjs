// Match only commands that can suppress reporting. commit_source validates
// the full command vocabulary before accepting any journal entry.
export const correctionPredicate = [
  'score', 'clock_set', 'edit_commit', 'end', 'reopen_live',
].map(command => `events @> '[{"command":"${command}"}]'::jsonb`).join(' or ');
