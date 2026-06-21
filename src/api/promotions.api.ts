import { api } from './axios';
import type { Promotion, CreatePromotionData, Condition } from '../types';

export const promotionsApi = {
  getAll: async (): Promise<Promotion[]> => {
    const { data } = await api.get('/promotions');
    return data.promotions || [];
  },

  getOne: async (id: number): Promise<Promotion> => {
    const { data } = await api.get(`/promotions/${id}`);
    return data.promotion;
  },

  getConditions: async (): Promise<Condition[]> => {
    const { data } = await api.get('/promotions/conditions');
    return data.conditions || [];
  },

  create: async (body: CreatePromotionData): Promise<Promotion> => {
    const { data } = await api.post('/promotions', body);
    return data.promotion;
  },

  update: async (id: number, body: Partial<CreatePromotionData>): Promise<Promotion> => {
    const { data } = await api.put(`/promotions/${id}`, body);
    return data.promotion;
  },

  toggle: async (id: number): Promise<Promotion> => {
    console.log(`[API] toggle promotion: id=${id}`);
    const { data } = await api.patch(`/promotions/${id}/toggle`);
    console.log('[API] toggle response:', data);
    return data.promotion;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/promotions/${id}`);
  },
};