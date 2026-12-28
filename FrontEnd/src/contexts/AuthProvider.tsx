import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import {
  clearSession,
  getSession,
  saveSession,
  saveUser,
} from '../services/session';
import type { AuthResponse, User } from '../types';
import {
  AuthContext,
  type Credentials,
  type RegisterInput,
} from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(
    () => getSession()?.user ?? null,
  );

  useEffect(() => {
    const onSession = (event: Event) => {
      const session = (event as CustomEvent<AuthResponse>).detail;
      saveSession(session);
      setUser(session.user);
    };
    const onLogout = () => setUser(null);
    window.addEventListener('auth:session', onSession);
    window.addEventListener('auth:logout', onLogout);
    return () => {
      window.removeEventListener('auth:session', onSession);
      window.removeEventListener('auth:logout', onLogout);
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      login: async (credentials: Credentials) => {
        const response = await api.post<AuthResponse>(
          '/auth/login',
          credentials,
        );
        saveSession(response.data);
        setUser(response.data.user);
        return response.data;
      },
      register: async (input: RegisterInput) => {
        const response = await api.post<AuthResponse>('/auth/register', input);
        saveSession(response.data);
        setUser(response.data.user);
        return response.data;
      },
      logout: async () => {
        const session = getSession();
        try {
          if (session?.refreshToken) {
            await api.post('/auth/logout', {
              refreshToken: session.refreshToken,
            });
          }
        } finally {
          clearSession();
          setUser(null);
        }
      },
      updateUser: (nextUser: User) => {
        saveUser(nextUser);
        setUser(nextUser);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
