import { useEffect, useRef, useState } from 'react';

export default function AnimatedActionButton({
  children,
  icon = null,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  duration = 2000,
  successHold = 500,
  className = '',
  onError,
  ariaLabel,
}) {
  const [phase, setPhase] = useState('idle');
  const [boxWidth, setBoxWidth] = useState(null);
  const btnRef = useRef(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const isBusy = phase === 'loading' || phase === 'success';
  const isCompact = phase === 'loading' || phase === 'success';

  const variantStyle =
    variant === 'secondary'
      ? {
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          border: '1px solid var(--border)',
        }
      : {
          backgroundColor:
            phase === 'error' ? 'var(--error)' : 'var(--accent)',
          color: 'var(--accent-ink)',
          border: '1px solid transparent',
        };

  async function handleClick(e) {
    if (disabled || isBusy) return;

    if (type !== 'submit' && !onClick) return;
    if (type === 'submit') {
      e.preventDefault();
    }

    if (btnRef.current) {
      setBoxWidth(btnRef.current.offsetWidth);
    }

    setPhase('loading');
    const started = Date.now();

    try {
      const result = onClick ? await onClick(e) : true;
      if (result === false) {
        throw new Error('Action failed');
      }

      const elapsed = Date.now() - started;
      const remaining = Math.max(0, duration - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining));
      }

      if (!aliveRef.current) return;
      setPhase('success');

      await new Promise((resolve) => window.setTimeout(resolve, successHold));
      if (!aliveRef.current) return;
      setPhase('idle');
      setBoxWidth(null);
    } catch (err) {
      if (!aliveRef.current) return;
      setPhase('error');
      if (onError) onError(err);
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        setPhase('idle');
        setBoxWidth(null);
      }, 1200);
    }
  }

  return (
    <span
      className="inline-flex items-center justify-center align-middle"
      style={boxWidth ? { minWidth: boxWidth + 'px', height: '44px' } : { height: '44px' }}
    >
      <button
        ref={btnRef}
        type={type}
        disabled={disabled || isBusy}
        onClick={handleClick}
        aria-label={ariaLabel}
        aria-busy={phase === 'loading'}
        className={
          'inline-flex h-[44px] items-center justify-center gap-2 overflow-hidden font-semibold select-none transition-all duration-300 disabled:opacity-50 ' +
          className
        }
        style={{
          ...variantStyle,
          width: isCompact ? '44px' : boxWidth ? boxWidth + 'px' : 'auto',
          paddingLeft: isCompact ? '0px' : '18px',
          paddingRight: isCompact ? '0px' : '18px',
          borderRadius: isCompact ? '9999px' : '12px',
          transform: phase === 'loading' ? 'scale(0.96)' : 'scale(1)',
        }}
      >
        {phase === 'idle' && (
          <>
            {icon && <span className="inline-flex shrink-0">{icon}</span>}
            <span className="whitespace-nowrap">{children}</span>
          </>
        )}

        {phase === 'loading' && (
          <svg
            className="rohaa-spin h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="2.5"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        )}

        {phase === 'success' && (
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path className="rohaa-tick-path" d="M5 13l4 4L19 7" />
          </svg>
        )}

        {phase === 'error' && (
          <span className="text-sm font-bold" role="alert">
            !
          </span>
        )}
      </button>
    </span>
  );
}
