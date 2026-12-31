import { useState } from 'react';

export default function AnimatedActionButton({
  children, icon, onClick, type = 'button', variant = 'primary',
  disabled = false, className = '', onError, ariaLabel, feedback = false,
}) {
  const [busy, setBusy] = useState(false);
  const secondary = variant === 'secondary';

  async function handleClick(event) {
    if (!onClick) return;
    if (type === 'submit') event.preventDefault();
    if (busy || disabled) return;
    setBusy(true);
    try {
      await onClick(event);
    } catch (error) {
      if (onError) onError(error);
      else throw error;
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center justify-center align-middle h-[44px]">
      <button type={type} disabled={disabled || busy} aria-busy={busy} aria-label={ariaLabel}
        data-feedback={feedback ? '' : undefined} onClick={handleClick}
        className={'inline-flex h-[44px] items-center justify-center gap-2 rounded-xl px-[18px] font-semibold select-none disabled:opacity-50 ' + className}
        style={{
          backgroundColor: secondary ? 'var(--surface)' : 'var(--accent)',
          color: secondary ? 'var(--ink)' : 'var(--accent-ink)',
          border: '1px solid ' + (secondary ? 'var(--border)' : 'transparent'),
        }}>
        {icon}<span className="whitespace-nowrap">{children}</span>
      </button>
    </span>
  );
}
