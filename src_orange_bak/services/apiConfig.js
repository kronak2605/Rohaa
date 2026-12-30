export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    const err = new Error('API base URL is not configured.');
    err.code = 'NO_API_BASE_URL';
    throw err;
  }

  const res = await fetch(API_BASE_URL + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const err = new Error('Request failed with status ' + res.status);
    err.status = res.status;
    throw err;
  }

  return res.json();
}
