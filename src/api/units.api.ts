import { api } from './axios';
import type { Unit } from '../types';

export const unitsApi = {
  getAll: async (): Promise<Unit[]> => {
    const { data } = await api.get('/units');
    return data.units || [];
  },
};