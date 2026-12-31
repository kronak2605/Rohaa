import AnalysisProgress from './AnalysisProgress';
import { useEffect, useRef, useState } from 'react';
import './ProjectAnalysisPage.css';
import ScopeReport from './ScopeReport';

const features = [
  ['Evidence-Linked Brief', 'Trace each finding to the client’s words.', 'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2 M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2'],
  ['Expectation Gap Simulator', 'Compare two ways to interpret a request.', 'M12 21v-6c0-6-8-4-8-10m0 0v5m0-5h5M12 15c0-6 8-4 8-10m0 0v5m0-5h-5'],
  ['Contradiction Detection', 'Spot conflicting instructions before you build.', 'M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3ZM12 9v5m0 3v.2'],
  ['Living Brief', 'Edit scope and track agreed deliverables.', 'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M18 2l4 4-11 11-5 1 1-5Z'],
];
const priority = { High: 1, Medium: 2, Low: 3 };

// Measure the fixed grid cell, so the rotating card never shifts its own centre.
function followPointer(event) {
  if (event.pointerType !== 'mouse' || !window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
  ).matches) return;

  const cell = event.currentTarget;
  const box = cell.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
  const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
  cell.style.setProperty('--light-x', x * 100 + '%');
  cell.style.setProperty('--light-y', y * 100 + '%');
  cell.style.setProperty('--tilt-x', (0.5 - y) * 9 + 'deg');
  cell.style.setProperty('--tilt-y', (x - 0.5) * 8 + 'deg');
  cell.dataset.tracking = 'true';
}

function resetTilt(event) {
  delete event.currentTarget.dataset.tracking;
}

function formatBrief(analysis) {
  if (!analysis.brief) return analysis.summary || '';
  return Object.entries(analysis.brief).map(([key, value]) => {
    const label = key[0].toUpperCase() + key.slice(1).replace(/[A-Z]/g, c => ' ' + c.toLowerCase());
    const text = Array.isArray(value) ? value.map(line => '• ' + line).join('\n') : value;
    return label + '\n' + (text || 'To be confirmed');
  }).join('\n\n');
}

const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function MessageHistory({ messages, quote, clear }) {
  const mark = useRef(null);
  const list = useRef(null);
  useEffect(() => {
    if (quote) mark.current?.scrollIntoView({ block: 'nearest' });
    else list.current.scrollTop = list.current.scrollHeight;
  }, [quote, messages.length]);
  return (
    <aside className="stitched source">
      <div className="report-line">
        <h2>Client message history</h2>
        <span className="tag">{messages.length}</span>
      </div>
      <ol className="messages" ref={list} aria-label="Client messages, oldest first" tabIndex={0}>
        {messages.map(({text, at}, i) => {
          const start = quote ? text.indexOf(quote) : -1;
          return <li key={i}>
            <div className="report-line">
              <b>{i ? 'Reply ' + i : 'Original request'}</b>
              <time dateTime={at}>{Number.isFinite(Date.parse(at)) ? timestamp.format(new Date(at)) : 'Time unavailable'}</time>
            </div>
            <div className="message">
              {start < 0 ? text : <>
                {text.slice(0, start)}<mark ref={mark}>{quote}</mark>{text.slice(start + quote.length)}
              </>}
            </div>
          </li>;
        })}
      </ol>
      {quote && <button onClick={clear}>Clear highlight</button>}
    </aside>
  );
}

function BriefDocument({ text }) {
  if (!text.trim()) return <p>To be confirmed</p>;
  return <div className="brief-document">
    {text.split(/\n\s*\n/).map((block, i) => {
      const [title, ...lines] = block.split('\n');
      return <div key={i}>
        {lines.length > 0 && <h3>{title}</h3>}
        <div>{lines.length ? lines.join('\n') : title}</div>
      </div>;
    })}
  </div>;
}

function Review({ groups, data, select, selected, tab }) {
  const [filter, setFilter] = useState('');
  const active = groups.find(([name, items]) => name === filter && items.length)
    || groups.find(([,items]) => items.length);
  if (tab === 2) return (
    <div className="report-panel">
      <h2>Conflicting instructions</h2>
      {!data.contradictions?.length && <p>No conflicts detected in this message.</p>}
      {data.contradictions?.map((item, i) => (
        <div key={i} className="finding">
          <strong>{typeof item === 'string' ? item : item.issue || item.summary || item.text}</strong>
          {(item.evidence || [item.a || item.first, item.b || item.second]).filter(Boolean).map((text, j) =>
            <button className="quote" aria-pressed={text === selected} key={j} onClick={() => select(text)}>“{text}”</button>)}
          <p>{item.explanation}</p>
          {item.question && <strong>{item.question}</strong>}
        </div>
      ))}
    </div>
  );
  if (tab === 1) return (
    <div className="report-panel">
      <h2>One request, two interpretations</h2>
      {!data.expectationGaps?.length && <p>No competing interpretations detected.</p>}
      {data.expectationGaps?.map((gap, i) => (
        <div key={i} className="finding">
          <strong>{typeof gap === 'string' ? gap : gap.requirement || gap.summary || gap.quote}</strong>
          {gap.evidence && <button className="quote" aria-pressed={gap.evidence === selected} onClick={() => select(gap.evidence)}>“{gap.evidence}”</button>}
          <div className="options">
            <div><b>Option A</b>{gap.interpretationA || gap.optionA || 'To be confirmed'}</div>
            <div><b>Option B</b>{gap.interpretationB || gap.optionB || 'To be confirmed'}</div>
          </div>
          <p>{gap.difference}</p>
          {gap.question && <strong>{gap.question}</strong>}
        </div>
      ))}
    </div>
  );
  return (
    <div className="report-panel scope-review">
      <h2>Scope review</h2>
      <div className="scope-filters" role="group" aria-label="Filter findings">
        {groups.map(([label, items]) => <button key={label} aria-pressed={active?.[0] === label}
          disabled={!items.length} onClick={() => { setFilter(label); select(''); }}>{label} · {items.length}</button>)}
      </div>
      {!active && <p>To be confirmed</p>}
      {active?.[1].map((item, index) => {
        const quote = item.evidence || item.quote;
        const title = typeof item === 'string' ? item : item.requirement || item.term || item.decision || item.title || item.text;
        const heading = <>{item.type && <span className="tag">{item.type}</span>} {title}</>;
        if (!quote && !item.reason && !item.decisionNeeded) return <div className="finding" key={index}>{heading}</div>;
        return <details key={active[0] + index} className="scope-detail" name="finding"
          onToggle={event => {
            if (event.currentTarget.open) select(quote || '');
            else if (selected === quote && !event.currentTarget.parentElement.querySelector('details[open]')) select('');
          }}>
          <summary>{heading}</summary>
          {quote && <button className="quote" onClick={() => select(quote)}>“{quote}”</button>}
          {item.reason && <p>{item.reason}</p>}
          {item.decisionNeeded && <div>{item.decisionNeeded}</div>}
        </details>;
      })}
    </div>
  );
}

export default function ProjectAnalysisPage({ project, onBack, onUpdateProject, onRetryAnalysis, onRecordClarification }) {
  const [tab, setTab] = useState(0);
  const [quote, setQuote] = useState('');
  const [draft, setDraft] = useState(null);
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState('');
  const data = project.analysis || {};
  const ready = Boolean(project.analysis);
  const busy = project.analysisState === 'Analysing';
  const messages = [{ text: project.requestText, at: project.createdAt }, ...(project.clarifications || [])];
  const remaining = Math.max(0, Math.min(10000, 40000 - messages.reduce((total, entry) => total + entry.text.length, 0)));
  const [editing, setEditing] = useState(false);
  const [latest, setLatest] = useState(false);
  const [page, setPage] = useState(0);
  const needsRefresh = !busy && (project.analysisState === 'Failed' ||
    messages.length - 1 > (project.analysedReplies || 0));
  const confirmed = (data.confirmed || []).filter(item => !item.excluded);
  const excluded = [...(data.exclusions || []), ...(data.confirmed || []).filter(item => item.excluded)];
  const groups = [['Confirmed', confirmed], ['Unclear', data.unclear || []],
    ['Missing', data.missing || []], ['Other scope', excluded]];

  const questions = [...(data.questions || [])].sort((a,b) => (priority[a.priority] || 4) - (priority[b.priority] || 4));
  const tasks = (data.deliverables || confirmed).map(item => typeof item === 'string'
    ? item : item.task || item.requirement || item.title || item.text);
  const generated = formatBrief(data);
  const brief = draft ?? (latest ? generated : project.editedBrief ?? generated);
  const hasEdits = project.editedBrief != null && project.editedBrief !== generated;
  const pageCount = Math.max(1, Math.ceil(questions.length / 3));
  const currentPage = Math.min(page, pageCount - 1);
  const checked = project.completedTasks || [];

  const metrics = [
    groups.reduce((n, [,items]) => n + items.length, 0) + ' findings',
    (data.expectationGaps?.length || 0) + ' gaps',
    (data.contradictions?.length || 0) + ' conflicts',
    tasks.filter(t => checked.includes(t)).length + '/' + tasks.length + ' done',
  ].map(text => text.replace(/^1 (finding|gap|conflict)s$/, '1 $1'));

  function openView(index) {
    setTab(index);
    setQuote('');
  }

  useEffect(() => { window.scrollTo(0, 0); }, [project.id]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Copied to clipboard');
    } catch {
      setNotice('Copy unavailable. Select the text to copy it manually.');
    }
  }

  return (
    <div className="report">
      <div className="report-head">
        <button onClick={onBack}>← Workspace</button>
        <div>
          <h1>{project.title}</h1>
          <div className="client-meta">{[project.client?.name, project.client?.phone, project.client?.email, project.status, project.analysisState].filter(Boolean).join(' · ')}</div>
        </div>
        <button className="project-status" data-feedback={project.status === 'Active' ? '' : undefined} onClick={() => onUpdateProject(project.id, {
          status: project.status === 'Active' ? 'Closed' : 'Active',
        })}>{project.status === 'Active' ? 'Close project' : 'Reopen project'}</button>
        {ready && <button className="questions" data-feedback="" aria-pressed={tab === 4} onClick={() => openView(4)}>
          Client questions ({questions.length}) →
        </button>}
      </div>
      {ready && <div className="feature-switch" role="group" aria-label="Analysis features">
        {features.map(([title, description, path], i) => (
          <div key={title} className="feature-cell" onPointerMove={followPointer}
            onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
            <button aria-pressed={tab === i} onClick={() => openView(i)}>
              <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>{metrics[i]}</span>
              <strong>{title}</strong>
              <small>{description}</small>
            </button>
          </div>
        ))}
      </div>}
      {ready && (busy || needsRefresh) && <div className="refresh-note report-line">
        {busy ? <AnalysisProgress compact updating startedAt={project.analysisStartedAt} /> : <>
          <span role="status">{project.analysisError || 'Refresh to include the latest replies.'} Showing the previous analysis.</span>
          <button onClick={onRetryAnalysis}>Refresh analysis</button>
        </>}
      </div>}
      <div className={'report-grid' + (tab >= 3 ? ' full-report' : '') + (tab === 4 ? ' client-questions' : '')}>
        {tab < 3 && <MessageHistory messages={messages} quote={quote} clear={() => setQuote('')} />}
        <div className="report-body" key={tab}>
          {!ready ? <div className="report-panel" role="status">
            {project.analysisState === 'Failed' ? <>
              <h2>Analysis couldn’t finish</h2>
              <p>{project.analysisError}</p>
              <button className="solid" onClick={() => onRetryAnalysis(project.id)}>Retry analysis</button>
            </> : <AnalysisProgress startedAt={project.analysisStartedAt} />}
          </div> : <>
            {tab < 3 && <Review key={project.analysedReplies} tab={tab} groups={groups} data={data} select={setQuote} selected={quote} />}
            {tab === 3 && <div className="brief-columns">
              <div className="report-panel">
                <div className="report-line">
                  <h2>Living Brief</h2>
                  <div className="brief-actions">
                    {hasEdits && !editing && <button onClick={() => setLatest(!latest)}>
                      {latest ? 'View saved edits' : 'View latest analysis'}
                    </button>}
                    <button disabled={!brief.trim()} onClick={() => copy(brief)}>Copy brief</button>
                    <button disabled={busy || needsRefresh} onClick={() => window.print()}>Print / Save PDF</button>
                    {!editing && <button className="solid" onClick={() => {
                      setDraft(brief);
                      setEditing(true);
                    }}>Edit brief</button>}
                  </div>
                </div>
                {hasEdits && !editing && <p>{latest ? 'Latest analysis' : 'Your saved version'}</p>}
                {editing ? <>
                  <textarea aria-label="Project brief" rows={10} value={brief} placeholder="To be confirmed"
                    onChange={e => setDraft(e.target.value)} />
                  <div className="brief-actions">
                    <button onClick={() => { setEditing(false); setDraft(null); }}>Cancel</button>
                    <button className="solid" disabled={!brief.trim()} onClick={() => {
                      onUpdateProject(project.id, { editedBrief: brief });
                      setEditing(false);
                      setDraft(null);
                      setLatest(false);
                      setNotice('Brief saved');
                    }}>Save changes</button>
                  </div>
                </> : <BriefDocument text={brief} />}
              </div>
              <div className="report-panel checklist">
                <div className="report-line">
                  <h2>Deliverables</h2>
                  <button disabled={!tasks.length} onClick={() => copy(tasks.map(task =>
                    (checked.includes(task) ? '- [x] ' : '- [ ] ') + task).join('\n'))}>Copy checklist</button>
                </div>
                {tasks.length > 0 && <div className="progress-row">
                  <progress value={tasks.filter(task => checked.includes(task)).length} max={tasks.length} />
                  {metrics[3]}
                </div>}
                {!tasks.length && <p>To be confirmed</p>}
                {tasks.map((task, i) => <label key={i} className="finding">
                  <input type="checkbox" checked={checked.includes(task)} onChange={e =>
                    onUpdateProject(project.id, { completedTasks: e.target.checked
                      ? [...checked, task] : checked.filter(t => t !== task) })} /> {task}
                </label>)}
              </div>
            </div>}
            {tab === 4 && <div className="question-columns">
              <div className="report-panel">
                <div className="report-line">
                  <h2>Questions for the client</h2>
                  <button disabled={!questions.length} onClick={() => copy(questions.map((q,i) =>
                    (i + 1) + '. ' + (q.question || q)).join('\n'))}>Copy questions</button>
                </div>
                {!questions.length && <p>No follow-up questions returned.</p>}
                {questions.slice(currentPage * 3, currentPage * 3 + 3).map((q,i) => <div key={i} className="finding">
                  {q.priority && <span className="tag" data-kind={q.priority}>{q.priority}</span>} {q.question || q}
                </div>)}
                {pageCount > 1 && <div className="report-line">
                  <button disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>← Previous</button>
                  {currentPage + 1} / {pageCount}
                  <button disabled={currentPage + 1 === pageCount} onClick={() => setPage(currentPage + 1)}>Next →</button>
                </div>}
              </div>
              <div className="report-panel">
                <h2>Client reply</h2>
                <p>Saving adds this reply to the message history and sends the conversation for a fresh analysis.</p>
                <textarea aria-label="Client reply" rows={4} placeholder="Paste the client’s message here"
                  value={reply} onChange={e => setReply(e.target.value)} />
                {reply.length > remaining && <p role="alert">Remove {reply.length - remaining} characters to fit the message history.</p>}
                <button className="solid" disabled={busy || !reply.trim() || reply.length > remaining} onClick={() => {
                  if (onRecordClarification(project.id, reply)) {
                    setNotice('✓ Reply saved to message history');
                    setReply('');
                    setPage(0);
                    openView(0);
                  }
                }}>{busy ? 'Updating…' : 'Save & update brief'}</button>
              </div>
            </div>}
          </>}
        </div>
      </div>
      {ready && !busy && !needsRefresh && <ScopeReport project={project} groups={groups} messages={messages}
        brief={brief} tasks={tasks} checked={checked} questions={questions} />}
      {notice && <div className="report-notice" role="status">{notice}</div>}
    </div>
  );
}
