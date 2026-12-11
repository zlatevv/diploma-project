import axios from 'axios';

export const AUTH_KEY = 'tms.auth';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : ''),
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    const token = raw ? JSON.parse(raw).token : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    /* ignore corrupt storage */
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.includes('/api/auth/')) {
      window.dispatchEvent(new Event('tms:unauthorized'));
    }
    return Promise.reject(err);
  },
);
