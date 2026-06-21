import { api } from './axios';
import type { DeliveryType } from '../types';

export const deliveryTypesApi = {
  getAll: async (): Promise<DeliveryType[]> => {
    const { data } = await api.get('/delivery-types');
    return data;
  },
};