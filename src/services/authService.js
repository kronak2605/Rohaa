import { API_BASE_URL, apiRequest } from './apiConfig';

const SESSION_KEY = 'rohaa-session-user';

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSessionProfile(profile) {
  if (!profile) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
  const safeProfile = {
    id: profile.id || 'user-' + Date.now(),
    isGuest: Boolean(profile.isGuest),
    fullName: profile.fullName || '',
    username: profile.username || '',
    email: profile.email || '',
    avatarUrl: profile.avatarUrl || '',
    role: profile.role || '',
    experience: profile.experience || '',
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    preference: profile.preference || '',
    bio: profile.bio || '',
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(safeProfile));
  return safeProfile;
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function startGuestSession() {
  return saveSessionProfile({
    id: 'guest',
    isGuest: true,
    fullName: 'Guest Workspace',
    username: 'guest',
    role: 'Guest reviewer',
    skills: [],
  });
}

export async function checkUsernameAvailability(username) {
  const clean = (username || '').trim().toLowerCase();
  if (clean.length < 3) {
    return { available: false, reason: 'Use at least 3 characters.' };
  }
  if (!API_BASE_URL) {
    return { available: true, reason: 'Checked locally (backend not connected).' };
  }
  return apiRequest('/api/auth/username?u=' + encodeURIComponent(clean));
}

export async function signInUser({ username, password }) {
  if (!username?.trim() || !password) {
    throw new Error('Enter both your username and password.');
  }
  if (!API_BASE_URL) {
    throw new Error(
      'Account sign-in needs the backend server. Use Continue as guest to explore the workspace.'
    );
  }
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: username.trim(), password }),
  });
  return saveSessionProfile(data.user || data);
}

export async function registerUser(payload) {
  if (!API_BASE_URL) {
    throw new Error(
      'Account creation needs the backend server. Use Continue as guest to explore the workspace.'
    );
  }
  const { password, confirmPassword, ...safeBody } = payload;
  const data = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...safeBody, password }),
  });
  return saveSessionProfile(data.user || data);
}
