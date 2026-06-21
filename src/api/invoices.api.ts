import { api } from './axios';
import type { Invoice } from '../types';

export const invoicesApi = {
  getAll: async (): Promise<Invoice[]> => {
    const { data } = await api.get('/invoices');
    return data.invoices || [];
  },

  create: async (body: any): Promise<Invoice> => {
    const { data } = await api.post('/invoices', body);
    return data.invoice;
  },

  confirm: async (id: number) => {
    const { data } = await api.patch(`/invoices/${id}/confirm`, {});
    return data;
  },

  delete: async (id: number) => {
    const { data } = await api.delete(`/invoices/${id}`);
    return data;
  },
};