import { apiRequest } from './apiConfig';

export function checkBackendHealth() {
  return apiRequest('/api/health', { method: 'GET' });
}

export async function analyzeRequestText(requestText, replies = [], previous, analysedReplies = 0) {
  const health = await checkBackendHealth();
  if (!health.supportsReplies) {
    throw new Error('The running Rohaa server is out of date. Restart the backend and retry.');
  }
  const openItems = ['unclear', 'missing'].flatMap(kind =>
    (previous?.[kind] || []).filter(item => item.id && (item.term || item.decision)).map(item => ({
      id: item.id, kind, subject: item.term || item.decision,
      decision: item.decisionNeeded || item.decision || '',
      question: previous.questions?.find(q => q.relatedId === item.id)?.question || '',
    }))
  );
  for (const conflict of previous?.contradictions || []) {
    if (!conflict.id || !conflict.issue || !Array.isArray(conflict.evidence)) continue;
    openItems.push({
      id: conflict.id, kind: 'contradiction', subject: conflict.issue,
      decision: conflict.explanation, question: conflict.question, evidence: conflict.evidence,
    });
  }
  const data = await apiRequest('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(replies.length ? {
      requestText, replies, openItems, analysedReplies,
      previousConfirmed: previous?.confirmed || [],
    } : { requestText }),
  });
  const raw = data?.analysis || data;
  if (!raw?.brief || !['confirmed', 'unclear', 'missing', 'exclusions', 'contradictions',
    'expectationGaps', 'deliverables', 'questions'].every(key => Array.isArray(raw[key]))) {
    throw new Error('The analysis is incomplete. Please retry.');
  }
  return normalizeAnalysisResponse(data);
}

export function normalizeAnalysisResponse(data) {
  const raw = data?.analysis || data || {};
  return {
    brief: raw.brief,
    exclusions: Array.isArray(raw.exclusions) ? raw.exclusions : [],
    deliverables: Array.isArray(raw.deliverables) ? raw.deliverables : undefined,
    confirmed: Array.isArray(raw.confirmed) ? raw.confirmed : [],
    unclear: Array.isArray(raw.unclear) ? raw.unclear : [],
    missing: Array.isArray(raw.missing) ? raw.missing : [],
    contradictions: Array.isArray(raw.contradictions) ? raw.contradictions : [],
    expectationGaps: Array.isArray(raw.expectationGaps) ? raw.expectationGaps : [],
    questions: Array.isArray(raw.questions) ? raw.questions : [],
    summary: typeof raw.summary === 'string' ? raw.summary : '',
  };
}
