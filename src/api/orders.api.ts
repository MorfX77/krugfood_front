import { api } from './axios';

import type { Order, OrderStatus, DeliveryType} from '../types';

export const ordersApi = {
  getAll: async (): Promise<Order[]> => {
    const { data } = await api.get('/orders');
    return data.orders || data || [];
  },

  getOne: async (id: number): Promise<Order> => {
    const { data } = await api.get(`/orders/${id}`);
    return data.order || data;
  },

  getStatuses: async (): Promise<OrderStatus[]> => {
    const { data } = await api.get('/orders/statuses');
    return data.statuses || data || [];
  },

  getDeliveryTypes: async (): Promise<DeliveryType[]> => {
    const { data } = await api.get('/delivery-types');
    return data.deliveryTypes || data || [];
  },

  updateStatus: async (id: number, statusId: number): Promise<Order> => {
    const { data } = await api.patch(`/orders/${id}/status`, { status_id: statusId });
    return data.order || data;
  },

  adminUpdate: async (id: number, body: any): Promise<Order> => {
    const { data } = await api.patch(`/orders/${id}/admin`, body);
    return data.order || data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/orders/${id}`);
  },

  cancel: async (id: number): Promise<Order> => {
    const { data } = await api.patch(`/orders/${id}/cancel`);
    return data.order || data;
  },

  takeOrder: async (id: number): Promise<void> => {
    await api.patch(`/orders/${id}/take`);
  },

};