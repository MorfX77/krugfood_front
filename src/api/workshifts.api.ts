import { api } from './axios';
import type { Workshift, CreateWorkshiftData, UpdateWorkshiftData } from '../types';

export const workshiftsApi = {
  getAll: async (params?: { active?: number }): Promise<Workshift[]> => {
    const { data } = await api.get('/workshifts', { params });
    return data.workshifts || [];
  },

  getActive: async (): Promise<Workshift[]> => {
    const { data } = await api.get('/workshifts/active');
    return data.workshifts || [];
  },

  getOne: async (id: number): Promise<Workshift> => {
    const { data } = await api.get(`/workshifts/${id}`);
    return data.workshift;
  },

  create: async (body: CreateWorkshiftData): Promise<Workshift> => {
    const { data } = await api.post('/workshifts', body);
    return data.workshift;
  },

  update: async (id: number, body: UpdateWorkshiftData): Promise<Workshift> => {
    const { data } = await api.put(`/workshifts/${id}`, body);
    return data.workshift;
  },

  close: async (id: number): Promise<Workshift> => {
    const { data } = await api.patch(`/workshifts/${id}/close`);
    return data.workshift;
  },

  open: async (id: number): Promise<Workshift> => {
    const { data } = await api.patch(`/workshifts/${id}/open`);
    return data.workshift;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/workshifts/${id}`);
  },

  generate: async (body: {
    date_from: string;
    date_to: string;
    work_days: number;
    off_days: number;
    start_time: string;
    end_time: string;
    user_ids: number[];
  }): Promise<{ message: string }> => {
    const { data } = await api.post('/workshifts/generate', body);
    return data;
  },
};
