import { api } from './axios';
import type { Condition } from '../types';

export const conditionsApi = {
  getAll: async (): Promise<Condition[]> => {
    const { data } = await api.get('/conditions');
    return data.conditions || data || [];
  },

  create: async (body: { content: string }): Promise<void> => {
    await api.post('/conditions', body);
  },

  update: async (id: number, body: { content: string }): Promise<void> => {
    await api.patch(`/conditions/${id}`, body);
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/conditions/${id}`);
  },
};