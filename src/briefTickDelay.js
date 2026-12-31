export async function animatePress(button) {
  if (!button || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { left, top, width, height } = button.getBoundingClientRect();
  if (!width || !height) return;
  const size = Math.min(42, Math.max(26, height), Math.max(26, width));
  const badge = document.createElement('div');
  badge.className = 'rohaa-feedback';
  badge.setAttribute('aria-hidden', 'true');
  Object.assign(badge.style, {
    left: left + (width - size) / 2 + 'px',
    top: top + (height - size) / 2 + 'px',
    width: size + 'px',
    height: size + 'px',
  });
  (button.closest('dialog[open]') || document.body).append(badge);
  const circle = 'inset(' + Math.max(0, (height-size)/2) + 'px ' +
    Math.max(0, (width-size)/2) + 'px round 999px)';
  const motion = button.animate([
    { clipPath: 'inset(0 round 0)', opacity: 1 },
    { clipPath: circle, opacity: 0, offset: 0.22 },
    { clipPath: circle, opacity: 0, offset: 0.76 },
    { clipPath: 'inset(0 round 0)', opacity: 1 },
  ], { duration: 580, easing: 'ease-in-out' });
  try {
    await motion.finished;
  } catch {
    // Navigation can cancel the effect.
  } finally {
    badge.remove();
  }
}

function feedback(event) {
  const button = event.target.closest?.('button[data-feedback]:enabled');
  if (button) animatePress(button);
}

document.addEventListener('click', feedback, true);
if (import.meta.hot) {
  import.meta.hot.dispose(() => document.removeEventListener('click', feedback, true));
}
