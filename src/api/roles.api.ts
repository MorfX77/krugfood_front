import { api } from './axios';
import type { Role } from '../types';

export const rolesApi = {
  getAll: async (): Promise<Role[]> => {
    const { data } = await api.get('/roles');
    return data.roles || [];
  },
};