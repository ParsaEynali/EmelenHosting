import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '../types';
import { clearSession, getSession, saveSession } from './session';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
});

api.interceptors.request.use((config) => {
  const session = getSession();
  if (session) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      !error.config ||
      error.response?.status !== 401
    ) {
      return Promise.reject(error);
    }
    const original = error.config as InternalAxiosRequestConfig & {
      retried?: boolean;
    };
    const session = getSession();
    if (
      original.retried ||
      !session?.refreshToken ||
      original.url?.includes('/auth/')
    ) {
      return Promise.reject(error);
    }
    original.retried = true;
    try {
      const response = await axios.post<AuthResponse>(
        `${api.defaults.baseURL}/auth/refresh`,
        {
          refreshToken: session.refreshToken,
        },
      );
      saveSession(response.data);
      window.dispatchEvent(
        new CustomEvent('auth:session', { detail: response.data }),
      );
      original.headers.Authorization = `Bearer ${response.data.accessToken}`;
      return api(original);
    } catch (refreshError) {
      clearSession();
      window.dispatchEvent(new Event('auth:logout'));
      return Promise.reject(refreshError);
    }
  },
);

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = (
      error.response?.data as { error?: { message?: string } } | undefined
    )?.error?.message;
    return message ?? 'ارتباط با سرور برقرار نشد؛ لطفاً دوباره تلاش کنید';
  }
  return 'خطای غیرمنتظره رخ داده است';
}
