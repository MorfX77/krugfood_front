import { api } from './axios';
import type { Product, CreateProductData } from '../types';

export const productsApi = {
  getAll: async (params?: { category_id?: number; on_sale?: number }): Promise<Product[]> => {
    const { data } = await api.get('/products', { params });
    return data.products || [];
  },

  getOne: async (id: number): Promise<Product> => {
    const { data } = await api.get(`/products/${id}`);
    return data.product;
  },

  create: async (body: CreateProductData): Promise<Product> => {
    const { data } = await api.post('/products', body);
    return data.product;
  },

  update: async (id: number, body: Partial<CreateProductData>): Promise<Product> => {
    const { data } = await api.put(`/products/${id}`, body);
    return data.product;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  toggleSale: async (id: number): Promise<Product> => {
    const { data } = await api.patch(`/products/${id}/toggle-sale`);
    return data.product;
  },

  importCSV: async (file: File): Promise<{ message: string; imported: number; errors?: string[] }> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await api.post('/products/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};