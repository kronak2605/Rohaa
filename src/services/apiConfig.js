export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  // Relative API paths use Vite's proxy or a same-origin deployment.
  let res;
  try {
    res = await fetch(API_BASE_URL + path, {
      credentials: 'same-origin',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
      signal: options.signal ?? AbortSignal.timeout(path === '/api/health' ? 8000 : 120000),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('The request timed out. Please retry.', { cause: error });
    throw new Error('Could not reach Rohaa. Check your connection and retry.', { cause: error });
  }

  if (!res.ok) {
    const messages = {
      400: 'Check the request and replies, then try again.',
      413: 'This conversation is too large for analysis.',
      429: 'Analysis limit reached. Retry in ' + (res.headers.get('Retry-After') || '60') + ' seconds.',
      502: 'Rohaa could not verify the analysis. Please retry.',
      503: 'Analysis is busy. Please retry shortly.',
    };
    const detail = path.startsWith('/api/auth/') ? await res.json().catch(() => null) : null;
    const authError = path.startsWith('/api/auth/') && res.status === 404
      ? 'Account services are missing on this server. Restart the Rohaa backend and try again.'
      : null;
    const err = new Error(detail?.error || authError || messages[res.status] || 'Rohaa is temporarily unavailable. Please retry.');
    err.status = res.status;
    throw err;
  }
  if (!res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The Rohaa API returned an unexpected response. Check the server connection.');
  }
  return res.json();
}
