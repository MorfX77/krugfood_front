import { api } from './axios';
import type {
  LoginData,
  RegisterData,
  AuthResponse,
  AuthUser
} from '../types';

export const authApi = {
  login: async (body: LoginData): Promise<AuthResponse> => {
    const { data } = await api.post('/auth/login', body);
    return data;
  },

  register: async (body: RegisterData): Promise<AuthResponse> => {
    const { data } = await api.post('/auth/register', body);
    return data;
  },

  me: async (): Promise<{ message: string; user: AuthUser }> => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};