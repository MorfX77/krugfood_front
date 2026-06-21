import { api } from './axios';

export const statsApi = {
  export: async (start?: string, end?: string) => {
    const { data } = await api.get('/stats/export', {
      params: { startDate: start, endDate: end },
      responseType: 'blob',
    });
    return data;
  },
};