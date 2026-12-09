// Game Length is an elapsed duration, with no rollover at 24 hours.
export function gameLength(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Unavailable';
  const minutes = Math.floor(seconds / 60);
  return [Math.floor(minutes / 60), minutes % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

// Leave the native picker mounted, including its options while it has focus.
export function updateDrivePicker(picker, presentation, {drives, selected, visible}) {
  presentation.hidden = !visible;
  if (!visible || picker.ownerDocument.activeElement === picker) return;
  const entries = [['all', 'All drives'], ...drives];
  if (entries.length !== picker.options.length || entries.some(([id, label], index) =>
    picker.options[index].value !== id || picker.options[index].text !== label)) {
    picker.replaceChildren(...entries.map(([id, label]) => new Option(label, id)));
  }
  picker.value = selected;
}
