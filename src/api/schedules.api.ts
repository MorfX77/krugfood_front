import { api } from './axios';
import type { Schedule } from '../types';

export const schedulesApi = {
  getAll: async (): Promise<Schedule[]> => {
    const { data } = await api.get('/schedules');
    return data.schedules || [];
  },

  getByUser: async (userId: number): Promise<Schedule[]> => {
    const { data } = await api.get(`/schedules/user/${userId}`);
    return data.schedules || [];
  },

  create: async (body: { fk_workshift: number; fk_user: number }): Promise<void> => {
    await api.post('/schedules', body);
  },

  bulkCreate: async (items: { fk_workshift: number; fk_user: number }[]): Promise<void> => {
    await api.post('/schedules/bulk', { items });
  },

  delete: async (body: { fk_workshift: number; fk_user: number }): Promise<void> => {
    await api.delete('/schedules', { data: body });
  },

  deleteUserFromShift: async (workshiftId: number, userId: number): Promise<void> => {
    await api.delete('/schedules', {
      data: {
        fk_workshift: workshiftId,
        fk_user: userId,
      },
    });
  },
};