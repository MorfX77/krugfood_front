import { api } from './axios';
import type { Activity, CreateActivityData } from '../types';

export const activitiesApi = {
  getAll: async (params?: { workshift_id?: number; user_id?: number }): Promise<Activity[]> => {
    const { data } = await api.get('/activities', { params });
    return data.activities || [];
  },

  getByWorkshift: async (id: number): Promise<Activity[]> => {
    const { data } = await api.get(`/activities/workshift/${id}`);
    return data.activities || [];
  },

  getByUser: async (id: number): Promise<Activity[]> => {
    const { data } = await api.get(`/activities/user/${id}`);
    return data.activities || [];
  },

  create: async (body: CreateActivityData): Promise<Activity> => {
    const { data } = await api.post('/activities', body);
    return data.activity;
  },

  delete: async (body: {
    workshift_id: number;
    user_id: number;
    order_id: number;
    order_status_id: number;
  }): Promise<void> => {
    await api.delete('/activities', { data: body });
  },
};