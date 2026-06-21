import { api } from './axios';
import type { PizzaSize } from '../types';

export const pizzaSizesApi = {
  getAll: async (): Promise<PizzaSize[]> => {
    const { data } = await api.get('/pizza_size');
    return Array.isArray(data) ? data : (data.sizes || []);
  },
};