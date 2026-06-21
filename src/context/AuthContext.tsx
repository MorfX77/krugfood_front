import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import axios from 'axios';
import { authApi } from '../api/auth.api';
import type {
  LoginData as AdminLoginData,
  RegisterData as AdminRegisterData,
} from '../types';
import clientApi from '../api/clientAxios';

type AuthMode = 'admin' | 'client';

type FlexibleUser = {
  id?: number;
  pk_user?: number;

  firstname?: string;
  lastname?: string;
  patronymic?: string | null;

  email?: string | null;
  number?: string;
  address?: string | null;
  card?: string | null;

  role?: string | number;
  role_id?: number;
  fk_role?: number;

  exp?: number;
  iat?: number;
};

type LoginInput = {
  login?: string;
  email?: string;
  number?: string;
  password: string;
};

type RegisterInput = {
  firstname?: string;
  lastname?: string;
  patronymic?: string | null;
  number?: string;
  email?: string;
  password?: string;
  address?: string | null;
  card?: string | null;
};

type ValidationErrors = Record<string, string> | null;

interface AuthContextValue {
  user: FlexibleUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (data: LoginInput) => Promise<FlexibleUser | null>;
  register: (data: RegisterInput) => Promise<FlexibleUser | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasRole: (roles: string | string[]) => boolean;

  // Часть друга
  token: string | null;
  isLoading: boolean;
  error: string | null;
  validationErrors: ValidationErrors;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = 'token';
const USER_KEY = 'user';
const AUTH_MODE_KEY = 'authMode';

function readUser(): FlexibleUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as FlexibleUser) : null;
  } catch {
    return null;
  }
}

function readAuthMode(): AuthMode {
  const mode = localStorage.getItem(AUTH_MODE_KEY);

  if (mode === 'client' || mode === 'admin') {
    return mode;
  }

  return 'admin';
}

function saveAuthMode(mode: AuthMode) {
  localStorage.setItem(AUTH_MODE_KEY, mode);
}

function decodeJwtPayload(token: string): FlexibleUser | null {
  try {
    const payload = token.split('.')[1];

    if (!payload) return null;

    const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/');

    const decodedPayload = decodeURIComponent(
      atob(normalizedPayload)
        .split('')
        .map((char) => {
          return `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`;
        })
        .join('')
    );

    return JSON.parse(decodedPayload) as FlexibleUser;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const decoded = decodeJwtPayload(token);

  if (!decoded?.exp) {
    return false;
  }

  return decoded.exp * 1000 < Date.now();
}

function normalizeUserFromToken(token: string): FlexibleUser | null {
  const decoded = decodeJwtPayload(token);

  if (!decoded) return null;

  return {
    ...decoded,
    id: decoded.id || decoded.pk_user,
    role: decoded.role,
    role_id:
      typeof decoded.role_id === 'number'
        ? decoded.role_id
        : typeof decoded.fk_role === 'number'
          ? decoded.fk_role
          : undefined,
  };
}

function getModeByCurrentPage(data?: LoginInput | RegisterInput): AuthMode {
  const path = window.location.pathname;

  // Админская авторизация
  if (path.startsWith('/auth')) {
    return 'admin';
  }

  // Клиентская авторизация
  if (path.startsWith('/login') || path.startsWith('/register')) {
    return 'client';
  }

  // Если форма прислала number без login/email — это, скорее всего, форма друга
  if (data && 'number' in data && !('login' in data) && !('email' in data)) {
    return 'client';
  }

  return readAuthMode();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FlexibleUser | null>(() => readUser());
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem(TOKEN_KEY));
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(null);

  const clearAuth = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_MODE_KEY);

    setToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const mode = readAuthMode();

    if (!savedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    if (isTokenExpired(savedToken)) {
      clearAuth();
      setLoading(false);
      return;
    }

    try {
      setToken(savedToken);

      if (mode === 'admin') {
        const res = await authApi.me();

        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        setUser(res.user);
      } else {
        const decodedUser = normalizeUserFromToken(savedToken);

        if (decodedUser) {
          localStorage.setItem(USER_KEY, JSON.stringify(decodedUser));
          setUser(decodedUser);
        }
      }
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (data: LoginInput): Promise<FlexibleUser | null> => {
    const mode = getModeByCurrentPage(data);

    setIsLoading(true);
    setLoading(true);
    setError(null);
    setValidationErrors(null);

    try {
      if (mode === 'admin') {
        const loginValue = data.login || data.email || data.number;

        if (!loginValue) {
          throw new Error('Введите логин, email или номер телефона');
        }

        const adminPayload: AdminLoginData = {
          login: loginValue,
          password: data.password,
        };

        const res = await authApi.login(adminPayload);

        const adminUser: FlexibleUser = res.user;

        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(adminUser));
        saveAuthMode('admin');

        setToken(res.token);
        setUser(adminUser);

        return adminUser;
      }

      const response = await clientApi.post('/login', data);

      const newToken = response.data.token;

      if (!newToken) {
        throw new Error('Сервер не вернул token');
      }

      const decodedUser = normalizeUserFromToken(newToken);

      localStorage.setItem(TOKEN_KEY, newToken);
      localStorage.setItem(USER_KEY, JSON.stringify(decodedUser));
      saveAuthMode('client');

      setToken(newToken);
      setUser(decodedUser);

      return decodedUser;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Ошибка авторизации');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ошибка авторизации');
      }

      throw err;
    } finally {
      setIsLoading(false);
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (data: RegisterInput): Promise<FlexibleUser | null> => {
    const mode = getModeByCurrentPage(data);

    setIsLoading(true);
    setLoading(true);
    setError(null);
    setValidationErrors(null);

    try {
      if (mode === 'admin') {
        const adminPayload: AdminRegisterData = {
          firstname: data.firstname || '',
          lastname: data.lastname || '',
          patronymic: data.patronymic || undefined,
          number: data.number || '',
          email: data.email || '',
          password: data.password || '',
        };

        const res = await authApi.register(adminPayload);

        const adminUser: FlexibleUser = res.user;

        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(adminUser));
        saveAuthMode('admin');

        setToken(res.token);
        setUser(adminUser);

        return adminUser;
      }

      const response = await clientApi.post('/register', data);

      if (response.data?.token) {
        const newToken = response.data.token;
        const decodedUser = normalizeUserFromToken(newToken);

        localStorage.setItem(TOKEN_KEY, newToken);
        localStorage.setItem(USER_KEY, JSON.stringify(decodedUser));
        saveAuthMode('client');

        setToken(newToken);
        setUser(decodedUser);

        return decodedUser;
      }

      return null;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        if (err.response.status === 422) {
          setValidationErrors(err.response.data?.errors || null);
        } else {
          setError(err.response.data?.message || 'Ошибка регистрации');
        }
      } else {
        setError('Ошибка сети');
      }

      throw err;
    } finally {
      setIsLoading(false);
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const mode = readAuthMode();

    try {
      if (mode === 'client') {
        await clientApi.post('/logout');
      }
    } catch (e) {
      console.error('Logout failed on server', e);
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const hasRole = useCallback(
    (roles: string | string[]) => {
      if (!user) return false;

      const need = (Array.isArray(roles) ? roles : [roles]).map((role) =>
        String(role).toLowerCase()
      );

      const userRole = String(user.role || '').toLowerCase();
      const userRoleId = user.role_id || user.fk_role;

      return need.some((role) => {
        return (
          role === userRole ||
          role === String(userRoleId).toLowerCase()
        );
      });
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: !!user,
      loading,
      isLoading,
      error,
      validationErrors,
      login,
      register,
      logout,
      refresh,
      hasRole,
    }),
    [
      user,
      token,
      loading,
      isLoading,
      error,
      validationErrors,
      login,
      register,
      logout,
      refresh,
      hasRole,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return ctx;
}