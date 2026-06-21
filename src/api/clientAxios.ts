import axios, { type AxiosInstance, type AxiosError } from 'axios';

const CLIENT_API_URL =
  import.meta.env.VITE_CLIENT_API_URL || 'http://localhost:3000/api/client';

export const clientApi: AxiosInstance = axios.create({
  baseURL: CLIENT_API_URL,
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

clientApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

clientApi.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login'
      ) {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default clientApi;