import { api } from './axios';

export interface StorageItem {
  pk_storage: number;
  quantity_in_stock: number;
  expiration_date?: string | null;
  fk_product: number;
  fk_unit?: number;
}

export interface StoragePayload {
  fk_product: number;
  fk_unit?: number;
  quantity_in_stock: number;
  expiration_date?: string;
}

export const storagesApi = {
  async getAll(): Promise<StorageItem[]> {
    const { data } = await api.get('/storages');

    return data.storages || data.products || data || [];
  },

  async create(body: StoragePayload) {
    const { data } = await api.post('/storages', body);
    return data;
  },

  async update(id: number, body: Partial<StoragePayload>) {
    const { data } = await api.patch(`/storages/${id}`, body);
    return data;
  },

  async delete(id: number) {
    const { data } = await api.delete(`/storages/${id}`);
    return data;
  },
};