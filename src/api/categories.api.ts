import { api } from './axios';
import type { Category } from '../types';

export const categoriesApi = {
  getAll: async (): Promise<Category[]> => {
    const { data } = await api.get('/categories');
    return data.categories || [];
  },

  getOne: async (id: number): Promise<Category> => {
    const { data } = await api.get(`/categories/${id}`);
    return data.category;
  },

  create: async (body: { name: string }): Promise<Category> => {
    const { data } = await api.post('/categories', body);
    return data.category;
  },

  update: async (id: number, body: { name: string }): Promise<Category> => {
    const { data } = await api.put(`/categories/${id}`, body);
    return data.category;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};