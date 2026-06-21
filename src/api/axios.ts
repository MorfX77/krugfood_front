import axios, { type AxiosInstance, type AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let isRedirecting = false;

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const authPath =
        path.startsWith('/profile') ||
        path.startsWith('/orders') ||
        path.startsWith('/product') ||
        path.startsWith('/reviews') ||
        path.startsWith('/about') ||
        path.startsWith('/cook')
          ? '/login'
          : '/auth';

      if (
        !isRedirecting &&
        typeof window !== 'undefined' &&
        window.location.pathname !== authPath
      ) {
        isRedirecting = true;
        window.location.assign(authPath);
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown, fallback = 'Произошла ошибка'): string {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { message?: string } | undefined)?.message ||
      error.message ||
      fallback
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}