// Enter and Space belong to the focused control. The letter keys still work
// for both players without moving focus between pads.
export function duelKey(event) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return '';
  const target = event.target;
  if (target?.isContentEditable || target?.closest?.('input, textarea, select')) return '';
  const key = event.key.toLowerCase();
  if ((key === 'enter' || key === ' ') && target?.closest?.('button, a[href]')) return '';
  return key;
}

export function bindPad(button, play) {
  // A held Enter would otherwise send repeated native clicks to one resonator.
  button.addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  });
  // Score on contact. Keyboard and assistive clicks have no pointer click count.
  button.addEventListener('pointerdown', (event) => {
    if (button.disabled || event.button !== 0) return;
    event.preventDefault();
    button.classList.add('pressed');
    play();
  });
  button.addEventListener('click', (event) => {
    if (!button.disabled && event.detail === 0) play();
  });
  const release = () => button.classList.remove('pressed');
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, release);
}
