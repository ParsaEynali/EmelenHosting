import type { AuthResponse, User } from '../types';

const storageKey = 'emelen.session';

export function getSession(): AuthResponse | null {
  const value = localStorage.getItem(storageKey);
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as AuthResponse;
  } catch {
    localStorage.removeItem(storageKey);
    return null;
  }
}

export function saveSession(session: AuthResponse) {
  localStorage.setItem(storageKey, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(storageKey);
}

export function saveUser(user: User) {
  const session = getSession();
  if (session) {
    saveSession({ ...session, user });
  }
}
