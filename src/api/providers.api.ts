import { api } from './axios';
import type { Provider, CreateProviderData, Product } from '../types';

export interface ProviderWithProducts extends Provider {
  products?: Product[];
}

export interface ProviderPayload extends CreateProviderData {
  product_ids?: number[];
}

export const providersApi = {
  getAll: async (): Promise<ProviderWithProducts[]> => {
    const { data } = await api.get('/providers');
    return data.providers || [];
  },

  create: async (body: ProviderPayload): Promise<ProviderWithProducts> => {
    const { data } = await api.post('/providers', body);
    return data.provider;
  },

  update: async (
    id: number,
    body: Partial<ProviderPayload>
  ): Promise<ProviderWithProducts> => {
    const { data } = await api.patch(`/providers/${id}`, body);
    return data.provider;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/providers/${id}`);
  },
};