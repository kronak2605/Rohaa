import { createPortal } from 'react-dom';
import './ScopeReport.css';

function Table({ columns, rows, widths, empty }) {
  return <table>
    <colgroup>{widths.map((width, i) => <col key={i} style={{width: width + '%'}} />)}</colgroup>
    <thead><tr>{columns.map(title => <th key={title}>{title}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map((row, i) => <tr key={i}>
      {row.map((cell, j) => <td key={j}>{cell}</td>)}
    </tr>) : <tr><td colSpan={columns.length}>{empty}</td></tr>}</tbody>
  </table>;
}

const quote = text => text ? '“' + (text.length > 220 ? text.slice(0, 219).trimEnd() + '…' : text) + '”' : '—';

export default function ScopeReport({ project, groups, brief, tasks, checked, questions }) {
  const data = project.analysis;
  const client = project.client || {};
  const fields = [
    ['Project / workspace', project.title], ['Client name & company', client.name],
    ['Status', project.status + '    □ Ready    □ Signed'], ['Phone number', client.phone],
    ['Email address', client.email], ['Review date / target launch',
      new Date().toLocaleDateString() + ' / ' + (data.brief?.deadline || 'To be confirmed')],
  ];
  const findings = groups.flatMap(([label, items]) => items.map(item => [
    typeof item === 'string' ? item : item.requirement || item.term || item.decision || item.title || item.text,
    quote(item.evidence || item.quote), <span className="print-category">{item.type || (item.excluded ? 'Excluded' : label)}</span>,
    item.decisionNeeded || item.reason || '',
  ]));
  const gaps = (data.expectationGaps || []).map(g => [
    typeof g === 'string' ? g : quote(g.evidence || g.quote || g.requirement),
    g.interpretationA || g.optionA, g.interpretationB || g.optionB, '□ A    □ B',
  ]);
  const conflicts = (data.contradictions || []).map(c => [
    typeof c === 'string' ? c : quote(c.evidence?.[0] || c.a || c.first || c.issue),
    c.evidence?.slice(1).map(quote).join('\n') || quote(c.b || c.second), c.question, '□ Open\n□ Resolved',
  ]);

  return createPortal(<div id="scope-print">
    <div className="print-kicker">Rohaa · Workspace scope review &amp; client sign-off</div>
    <h1>Project Scope &amp; Contradiction Review Sheet</h1>
    <div className="print-fields">{fields.map(([label, value]) =>
      <div key={label}><b>{label}</b>{value || 'To be confirmed'}</div>)}</div>
    <div className="sheet-block">
      <h2>1. Evidence-Linked Brief</h2>
      <Table columns={['Finding / Requirement','Client excerpt','Category','Clarification']}
        rows={findings} widths={[30,30,15,25]} empty="To be confirmed" />
    </div>
    <div className="sheet-block">
      <h2>2. Expectation Gap Simulator</h2>
      <Table columns={['Quoted phrase','Reading A','Reading B','Approved']}
        rows={gaps} widths={[23,31,31,15]} empty="No competing interpretations identified." />
    </div>
    <div className="print-kicker new-sheet">Rohaa · {project.title} · Resolution &amp; sign-off</div>
    <h1>Contradiction Detection &amp; Living Brief</h1>
    <div className="sheet-block">
      <h2>3. Contradiction Detection Log</h2>
      <Table columns={['Instruction A','Conflicting instruction B','Decision needed','Status']}
        rows={conflicts} widths={[28,28,27,17]} empty="No open contradictions identified." />
    </div>
    <div className="sheet-block">
      <h2>4. Client Questions &amp; Billing Rules</h2>
      {questions.map((q, i) => <div className="answer-line" key={i}>
        <b>Q{i+1}. {q.priority}</b> {q.question || q}
      </div>)}
      <div className="answer-line">Deposit, payment method &amp; refund terms (if applicable)</div>
      <div className="answer-line">GST invoicing, client-supplied assets &amp; third-party approvals (if applicable)</div>
    </div>
    <div className="sheet-block">
      <h2>5. Living Brief — Agreed Deliverables</h2>
      <div className="print-brief">
        {(brief || 'To be confirmed').split(/\n\n+/).map((section, index) => {
          const [heading, ...lines] = section.split('\n');
          if (project.editedBrief === brief || !lines.length) return <p key={index}>{section}</p>;
          return <div key={index}>
            <b>{heading}</b>{lines.map((line, i) => <div key={i}>{line}</div>)}
          </div>;
        })}
      </div>
      <Table columns={['Done','Agreed deliverable','Phase','Owner / due date']}
        widths={[9,49,17,25]} rows={tasks.map((task,i) => [
          checked.includes(task) ? '☑' : '□', task, '□ P1  □ P2', data.deliverables?.[i]?.owner || '',
        ])} empty="To be confirmed" />
    </div>
    <div className="sign-off">
      <h2>Client sign-off</h2>
      By signing, both parties approve the scope, resolutions and delivery phases recorded here.
      <div><span>Client signature &amp; name</span><span>Project lead signature</span><span>Date signed</span></div>
    </div>
  </div>, document.body);
}
