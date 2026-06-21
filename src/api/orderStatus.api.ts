import { api } from './axios';
import type { OrderStatus } from '../types';

export const orderStatusApi = {
  getAll: async (): Promise<OrderStatus[]> => {
    const { data } = await api.get('/order-status');
    return data;
  },
};