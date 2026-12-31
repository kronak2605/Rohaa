import { apiRequest } from './apiConfig';

const guestKey = 'rohaa-session-user';

function auth(path, method = 'GET', body) {
  return apiRequest('/api/auth/' + path, {
    method,
    headers: { 'X-Rohaa': '1' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function guestProfile() {
  try {
    const value = JSON.parse(localStorage.getItem(guestKey));
    return value?.isGuest === true ? { ...value, id: 'guest' } : null;
  } catch {
    return null;
  }
}

export async function getSavedSession() {
  const guest = guestProfile();
  if (guest) return {user:guest};
  const session = await auth('session');
  return session.user ? session : null;
}

export async function saveSessionProfile(user, patch) {
  if (user.isGuest) {
    const updated = {...user, ...patch};
    localStorage.setItem(guestKey, JSON.stringify(updated));
    return updated;
  }
  const result = await auth('profile', 'PATCH', {...patch, accountId:user.id});
  return result.user;
}

export async function clearSession(user) {
  if (!user.isGuest) await auth('logout', 'POST', {});
  localStorage.removeItem(guestKey);
}

export function startGuestSession() {
  const user = {
    id:'guest', isGuest:true, fullName:'Guest Workspace', username:'guest',
    role:'Guest reviewer', skills:[],
  };
  localStorage.setItem(guestKey, JSON.stringify(user));
  return { user };
}

export async function checkUsernameAvailability(username) {
  const clean = username.trim().toLowerCase();
  if (clean.length < 3) return {available:false,reason:'Use at least 3 characters.'};
  return auth('username?u=' + encodeURIComponent(clean));
}

export async function signInUser({ username, password }) {
  if (!username?.trim() || !password) throw new Error('Enter your username and password.');
  const session = await auth('login','POST',{ username:username.trim(), password });
  localStorage.removeItem(guestKey);
  return session;
}

export async function registerUser(payload) {
  const body = {...payload};
  delete body.confirmPassword;
  const session = await auth('register','POST',body);
  localStorage.removeItem(guestKey);
  return session;
}

export function persistWorkspace(accountId, projects, revision) {
  return auth('projects','PUT',{accountId,projects,revision});
}
