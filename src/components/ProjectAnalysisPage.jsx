import { useState } from 'react';
import AnimatedActionButton from './AnimatedActionButton';

const BADGE_STYLES = {
  Confirmed: {
    color: 'var(--success)',
    border: 'var(--success)',
    background: '#DCE3D0',
  },
  Excluded: { color: 'var(--muted)', border: 'var(--border)' },
  Unclear: { color: 'var(--warning)', border: 'var(--warning)' },
  Missing: { color: 'var(--error)', border: 'var(--error)' },
};

function Badge({ label }) {
  const tone = BADGE_STYLES[label] || {
    color: 'var(--muted)',
    border: 'var(--border)',
  };
  return (
    <span
      className="inline-block shrink-0 rounded-lg border px-2 py-0.5 text-xs font-semibold"
      style={{
        color: tone.color,
        borderColor: tone.border,
        backgroundColor: tone.background || 'transparent',
      }}
    >
      {label}
    </span>
  );
}

export default function ProjectAnalysisPage({
  project,
  onBack,
  onUpdateProject,
  onRecordClarification,
  onRetryAnalysis,
}) {
  const [selectedQuote, setSelectedQuote] = useState('');
  const [briefText, setBriefText] = useState(
    project.editedBrief ?? project.analysis?.summary ?? ''
  );
  const [clarification, setClarification] = useState('');
  const [notice, setNotice] = useState('');

  const analysis = project.analysis;
  const confirmed = analysis?.confirmed || [];
  const unclear = analysis?.unclear || [];
  const missing = analysis?.missing || [];
  const expectationGaps = analysis?.expectationGaps || [];
  const contradictions = analysis?.contradictions || [];
  const questions = analysis?.questions || [];

  const phase1Items = [
    ...confirmed.map((item) => ({
      title: typeof item === 'string' ? item : item.title || item.text,
      quote: typeof item === 'string' ? '' : item.quote || '',
      badge: typeof item === 'object' && item.excluded ? 'Excluded' : 'Confirmed',
      excluded: Boolean(typeof item === 'object' && item.excluded),
    })),
    ...unclear.map((item) => ({
      title: typeof item === 'string' ? item : item.title || item.text,
      quote: typeof item === 'string' ? '' : item.quote || '',
      badge: 'Unclear',
      excluded: true,
    })),
    ...missing.map((item) => ({
      title: typeof item === 'string' ? item : item.title || item.text,
      quote: typeof item === 'string' ? '' : item.quote || '',
      badge: 'Missing',
      excluded: true,
    })),
  ];

  const positiveDeliverables = phase1Items.filter(
    (item) => item.badge === 'Confirmed' && !item.excluded
  );
  const confirmedRequirementCount = confirmed.filter(
    (item) => typeof item !== 'object' || !item.excluded
  ).length;
  const unclearRequirementCount = unclear.length + missing.length;
  const hasOpenScopeItems =
    unclearRequirementCount > 0 ||
    expectationGaps.length > 0 ||
    contradictions.length > 0 ||
    questions.length > 0;
  const readinessMessage =
    project.analysisState === 'Failed'
      ? 'Analysis could not finish. Retry to assess the scope.'
      : project.analysisState === 'Analysing'
        ? 'Scope is being assessed from the client request.'
        : hasOpenScopeItems
          ? 'Some details still need clarification before the scope is settled.'
          : confirmedRequirementCount > 0
            ? 'Confirmed requirements are ready for your scope review.'
            : 'No requirements have been confirmed yet.';

  function renderHighlightedRequest() {
    const raw = project.requestText || '';
    const q = (selectedQuote || '').trim();
    if (!q) return raw;
    const idx = raw.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return raw;
    return (
      <>
        {raw.slice(0, idx)}
        <mark
          className="rounded px-1 font-semibold"
          style={{
            backgroundColor: 'var(--surface-2)',
            color: 'var(--accent)',
          }}
        >
          {raw.slice(idx, idx + q.length)}
        </mark>
        {raw.slice(idx + q.length)}
      </>
    );
  }

  async function copyContent(text, label) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
    setNotice(label + ' copied.');
    window.setTimeout(() => setNotice(''), 2000);
    return true;
  }

  async function handleSaveBrief() {
    onUpdateProject(project.id, { editedBrief: briefText });
    setNotice('Brief updated.');
    window.setTimeout(() => setNotice(''), 2000);
    return true;
  }

  async function handleClarifySubmit(e) {
    if (e?.preventDefault) e.preventDefault();
    if (!clarification.trim()) return false;
    const ok = await onRecordClarification(project.id, clarification.trim());
    if (ok !== false) setClarification('');
    return ok;
  }

  const cardStyle = {
    backgroundColor: 'var(--surface)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-6 py-8 md:px-10">
      <div
        className="flex flex-wrap items-start justify-between gap-4 border-b pb-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium underline underline-offset-4"
            style={{ color: 'var(--muted)' }}
          >
            Back to workspace
          </button>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <h1 className="text-2xl font-bold tracking-tight">
              {project.title}
            </h1>
            <Badge label={project.status} />
            <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
              {project.analysisState}
            </span>
          </div>
          {(project.client?.name ||
            project.client?.phone ||
            project.client?.email) && (
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              {project.client.name ? 'Client: ' + project.client.name : ''}
              {project.client.phone ? ' · ' + project.client.phone : ''}
              {project.client.email ? ' · ' + project.client.email : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <AnimatedActionButton
            variant="secondary"
            duration={350}
            successHold={350}
            onClick={() =>
              copyContent(briefText || project.requestText, 'Project brief')
            }
          >
            Copy brief
          </AnimatedActionButton>
          <AnimatedActionButton
            variant="secondary"
            duration={350}
            successHold={350}
            onClick={() =>
              copyContent(
                questions.length
                  ? questions.map((q, i) => i + 1 + '. ' + q).join('\n')
                  : 'To be confirmed',
                'Questions'
              )
            }
          >
            Copy questions
          </AnimatedActionButton>
          <AnimatedActionButton
            variant="secondary"
            duration={350}
            successHold={350}
            onClick={() =>
              copyContent(
                positiveDeliverables.length
                  ? positiveDeliverables.map((d) => '- [ ] ' + d.title).join('\n')
                  : 'To be confirmed',
                'Checklist'
              )
            }
          >
            Copy checklist
          </AnimatedActionButton>
        </div>
      </div>

      {notice && (
        <p className="text-xs font-medium" style={{ color: 'var(--success)' }}>
          {notice}
        </p>
      )}

      <section
        className="space-y-3 border-y px-5 py-4"
        style={{ backgroundColor: '#F7F1E7', borderColor: '#E3D9CB' }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold" style={{ color: '#214B3B' }}>
            Live Scope Lens
          </h2>
          <span className="text-xs" style={{ color: '#393A35' }}>
            Current read of the client request
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border-l pl-3" style={{ borderColor: '#E3D9CB' }}>
            <p className="text-xs font-semibold">Confirmed requirements</p>
            <p className="mt-1 text-lg font-bold" style={{ color: '#214B3B' }}>
              {confirmedRequirementCount}
            </p>
          </div>
          <div className="border-l pl-3" style={{ borderColor: '#E3D9CB' }}>
            <p className="text-xs font-semibold">Unclear requirements</p>
            <p className="mt-1 text-lg font-bold" style={{ color: '#B9653E' }}>
              {unclearRequirementCount}
            </p>
          </div>
          <div className="border-l pl-3" style={{ borderColor: '#E3D9CB' }}>
            <p className="text-xs font-semibold">Potential contradictions</p>
            <p className="mt-1 text-lg font-bold" style={{ color: '#B9653E' }}>
              {contradictions.length}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-0 lg:grid-cols-[30%_70%]">
        <aside
          className="space-y-3 border-r p-6 lg:sticky lg:top-24"
          style={{ ...cardStyle, backgroundColor: '#E6ECE2', borderColor: '#E3E7E2' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Original client message</h2>
            {selectedQuote && (
              <button
                type="button"
                onClick={() => setSelectedQuote('')}
                className="text-xs underline"
                style={{ color: 'var(--muted)' }}
              >
                Clear highlight
              </button>
            )}
          </div>
          <p
            className="whitespace-pre-wrap border p-4 text-sm leading-relaxed"
            style={{
              ...inputStyle,
              backgroundColor: '#F7F1E7',
              borderColor: '#E3D9CB',
            }}
          >
            {renderHighlightedRequest()}
          </p>
        </aside>

        <section className="flex min-w-0 flex-col gap-6 bg-white px-6 py-6">
          {project.analysisState === 'Failed' && (
            <div className="space-y-3 border-b p-6" style={cardStyle}>
              <Badge label="Missing" />
              <p className="text-sm font-medium">
                {project.analysisError || 'Analysis could not complete yet.'}
              </p>
              <AnimatedActionButton
                duration={600}
                onClick={() => onRetryAnalysis(project.id)}
              >
                Retry analysis
              </AnimatedActionButton>
            </div>
          )}

          {project.analysisState === 'Analysing' && (
            <div className="space-y-2 border-b p-6" style={cardStyle}>
              <h2 className="text-base font-semibold">Analysis in progress</h2>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                Waiting for the backend analysis response. Unresolved items stay marked To be confirmed.
              </p>
            </div>
          )}

          <div className="space-y-4 border-b p-6" style={cardStyle}>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Report 1 / Feature 1
              </p>
              <h2 className="mt-0.5 text-lg font-bold">Evidence-Linked Brief</h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                List of requirements tied directly to exact client quotes:
              </p>
            </div>

            {phase1Items.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                To be confirmed
              </p>
            ) : (
              <div className="space-y-2.5">
                {phase1Items.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => item.quote && setSelectedQuote(item.quote)}
                    className="flex w-full items-start justify-between gap-4 border-b p-3.5 text-left"
                    style={inputStyle}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs" style={{ color: 'var(--muted)' }}>
                        {item.quote || 'To be confirmed'}
                      </p>
                    </div>
                    <Badge label={item.badge} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 border-b p-6" style={cardStyle}>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Report 2 / Feature 2
              </p>
              <h2 className="mt-0.5 text-lg font-bold">
                Expectation Gap Simulator
              </h2>
            </div>

            {expectationGaps.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                To be confirmed
              </p>
            ) : (
              <div className="space-y-4">
                {expectationGaps.map((gap, idx) => {
                  const quote =
                    typeof gap === 'string' ? gap : gap.quote || gap.summary || '';
                  const optionA =
                    typeof gap === 'object' && gap.optionA
                      ? gap.optionA
                      : 'To be confirmed';
                  const optionB =
                    typeof gap === 'object' && gap.optionB
                      ? gap.optionB
                      : 'To be confirmed';
                  const clarificationQ =
                    typeof gap === 'object' && gap.question
                      ? gap.question
                      : 'To be confirmed';
                  return (
                    <div key={idx} className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs font-semibold">Gap Analysis:</p>
                        <p className="text-xs" style={{ color: 'var(--muted)' }}>
                          &ldquo;{quote}&rdquo;
                        </p>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                        <div className="border p-3" style={inputStyle}>
                          <p className="text-xs font-semibold">Option A</p>
                          <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                            {typeof optionA === 'string' ? optionA : optionA.label}
                          </p>
                        </div>

                        <span
                          className="text-center text-xs font-semibold"
                          style={{ color: 'var(--muted)' }}
                        >
                          VS
                        </span>

                        <div className="border p-3" style={inputStyle}>
                          <p className="text-xs font-semibold">Option B</p>
                          <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                            {typeof optionB === 'string' ? optionB : optionB.label}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold">Clarification:</p>
                        <p className="text-xs" style={{ color: 'var(--muted)' }}>
                          {clarificationQ}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4 border-b p-6" style={cardStyle}>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Report 3 / Feature 3
              </p>
              <h2 className="mt-0.5 text-lg font-bold">
                Contradiction Detection
              </h2>
            </div>

            {contradictions.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                To be confirmed
              </p>
            ) : (
              <div className="space-y-4">
                {contradictions.map((item, idx) => {
                  const first =
                    typeof item === 'object' ? item.a || item.first || '' : '';
                  const second =
                    typeof item === 'object' ? item.b || item.second || '' : '';
                  const summary =
                    typeof item === 'string'
                      ? item
                      : item.summary || item.text || '';
                  const prompt =
                    typeof item === 'object' && item.question
                      ? item.question
                      : 'To be confirmed';
                  return (
                    <div key={idx} className="space-y-3 text-sm">
                      <div
                        className="border p-4 text-xs leading-relaxed"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--warning)',
                        }}
                      >
                        <p className="font-semibold">Contradiction Detected:</p>
                        {first && second ? (
                          <p className="mt-1" style={{ color: 'var(--muted)' }}>
                            &ldquo;{first}&rdquo; vs &ldquo;{second}&rdquo;
                          </p>
                        ) : (
                          <p className="mt-1" style={{ color: 'var(--muted)' }}>
                            {summary}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold">Resolution prompt:</p>
                        <p className="text-xs" style={{ color: 'var(--muted)' }}>
                          {prompt}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3 border-b p-6" style={cardStyle}>
            <h2 className="text-base font-semibold">Editable project brief</h2>
            <textarea
              rows={4}
              value={briefText}
              onChange={(e) => setBriefText(e.target.value)}
              placeholder="To be confirmed"
              className="w-full rounded-xl border p-3.5 text-sm outline-none"
              style={inputStyle}
            />
            <AnimatedActionButton
              duration={450}
              successHold={350}
              onClick={handleSaveBrief}
            >
              Save changes
            </AnimatedActionButton>
          </div>

          <div className="space-y-3 border-b p-6" style={cardStyle}>
            <h2 className="text-base font-semibold">Deliverables checklist</h2>
            {positiveDeliverables.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                To be confirmed (only confirmed positive requirements appear
                here).
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {positiveDeliverables.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 border-b p-3"
                    style={inputStyle}
                  >
                    <input type="checkbox" aria-label="Deliverable completed" />
                    <span>{item.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={handleClarifySubmit}
            className="space-y-3 border-b p-6"
            style={cardStyle}
          >
            <h2 className="text-base font-semibold">
              Record client clarification
            </h2>
            <textarea
              rows={3}
              value={clarification}
              onChange={(e) => setClarification(e.target.value)}
              placeholder="Paste the client's reply to update the living brief..."
              className="w-full rounded-xl border p-3 text-sm outline-none"
              style={inputStyle}
            />
            <AnimatedActionButton
              type="submit"
              duration={600}
              successHold={350}
              onClick={handleClarifySubmit}
            >
              Save changes
            </AnimatedActionButton>
          </form>
        </section>
      </div>

      <div
        className="border-y px-5 py-4"
        style={{ backgroundColor: '#F7F1E7', borderColor: '#E3D9CB' }}
      >
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#214B3B' }}>
          Scope readiness
        </p>
        <p className="mt-1 text-sm" style={{ color: '#393A35' }}>
          {readinessMessage}
        </p>
      </div>
    </div>
  );
}
