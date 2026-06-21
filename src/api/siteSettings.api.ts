import { api } from './axios';
import type { SiteSettings } from '../types';


export const siteSettingsApi = {
  getSettings: async (): Promise<SiteSettings> => {
    const { data } = await api.get('/settings');
    return data;
  },
  updateSettings: async (settings: Partial<SiteSettings>): Promise<SiteSettings> => {
    const { data } = await api.put('/settings', settings);
    return data.settings;
  },
};
