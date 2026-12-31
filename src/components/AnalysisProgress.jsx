import { useEffect, useState } from 'react';

export default function AnalysisProgress({ startedAt, compact = false, updating = false }) {
  const [seconds, setSeconds] = useState(() =>
    startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0
  );
  useEffect(() => {
    const start = startedAt || Date.now();
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const label = updating ? 'Updating brief' : 'Analysing request';
  return (
    <span className={'analysis-progress' + (compact ? ' compact' : '')}>
      <svg viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M24 3H10a4 4 0 0 0-4 4v30a4 4 0 0 0 4 4h20a4 4 0 0 0 4-4V13L24 3Z" />
        <path d="M24 3v10h10M13 19h14M13 25h14M13 31h8" />
        <path className="scan-line" d="M2 14h36" strokeWidth="3" />
      </svg>
      <span className="progress-info">
        <span className="progress-label">
          <span role="status">{label}</span>
          <span role="timer" aria-label="Elapsed time">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
        </span>
        <span className="progress-track" role="progressbar" aria-label={label} />
        {!compact && <span className="progress-caption">
          {seconds >= 30 ? 'Still working. You can return to the workspace while this finishes.'
            : 'Checking the client’s words for requirements, open questions and conflicts.'}
        </span>}
      </span>
    </span>
  );
}
