import { apiRequest } from './apiConfig';

export function checkBackendHealth() {
  return apiRequest('/api/health', { method: 'GET' });
}

export async function analyzeRequestText(requestText) {
  const data = await apiRequest('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ requestText }),
  });
  return normalizeAnalysisResponse(data);
}

export async function submitClarification({ projectId, answerText, requestText }) {
  const data = await apiRequest('/api/clarify', {
    method: 'POST',
    body: JSON.stringify({ projectId, answerText, requestText }),
  });
  return normalizeAnalysisResponse(data);
}

export function normalizeAnalysisResponse(data) {
  const raw = data?.analysis || data || {};
  return {
    confirmed: Array.isArray(raw.confirmed) ? raw.confirmed : [],
    unclear: Array.isArray(raw.unclear) ? raw.unclear : [],
    missing: Array.isArray(raw.missing) ? raw.missing : [],
    contradictions: Array.isArray(raw.contradictions) ? raw.contradictions : [],
    expectationGaps: Array.isArray(raw.expectationGaps) ? raw.expectationGaps : [],
    questions: Array.isArray(raw.questions) ? raw.questions : [],
    summary: typeof raw.summary === 'string' ? raw.summary : '',
  };
}
