import { api } from './axios';
import type { User, CreateUserData, BonusHistory, Role } from '../types';

export const usersApi = {
  getAll: async (params?: { role_id?: number; search?: string }): Promise<User[]> => {
    const { data } = await api.get('/users', { params });
    return data.users || [];
  },

  getStaff: async (): Promise<User[]> => {
    const { data } = await api.get('/users/staff');
    return data.users || [];
  },

  getRoles: async (): Promise<Role[]> => {
    const { data } = await api.get('/users/roles');
    return data.roles || [];
  },

  getOne: async (id: number): Promise<User> => {
    const { data } = await api.get(`/users/${id}`);
    return data.user;
  },

  create: async (body: CreateUserData): Promise<User> => {
    const { data } = await api.post('/users', body);
    return data.user;
  },

  update: async (id: number, body: Partial<CreateUserData>): Promise<User> => {
    const { data } = await api.put(`/users/${id}`, body);
    return data.user;
  },

  changeRole: async (id: number, roleId: number): Promise<string> => {
    const { data } = await api.patch(`/users/${id}/role`, { role_id: roleId });
    return data.message;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  getBonusHistory: async (id: number): Promise<BonusHistory[]> => {
    const { data } = await api.get(`/users/${id}/bonus-history`);
    return data.history || [];
  },

  removeUserFromShifts: async (id: number): Promise<{ message: string; deletedCount: number }> => {
    const { data } = await api.delete(`/users/${id}/shifts`);
    return data;
  },
};
