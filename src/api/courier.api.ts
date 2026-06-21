import { api } from './axios';

import type { OrderFull, OrderStatus, Workshift } from '../types';

export const courierApi = {
  /** Заказы, доступные для курьера (готовы к доставке) */
  getAvailableOrders: async (): Promise<OrderFull[]> => {
    const { data } = await api.get('/orders', {
      params: { available_for_courier: 1 },
    });
    return data.orders || [];
  },

  /** Заказы, которые взял текущий курьер */
  getMyActiveOrders: async (courierId: number): Promise<OrderFull[]> => {
    const { data } = await api.get('/orders', {
      params: { my_courier_id: courierId },
    });
    return data.orders || [];
  },

  getOrderStatuses: async (): Promise<OrderStatus[]> => {
    const { data } = await api.get('/orders/statuses');
    return data.statuses || [];
  },

  /** Взять заказ */
  takeOrder: async (orderId: number): Promise<void> => {
    await api.patch(`/orders/${orderId}/take`);
  },

  /** Изменить статус заказа */
  updateOrderStatus: async (id: number, statusId: number): Promise<void> => {
    await api.patch(`/orders/${id}/status`, { status_id: statusId });
  },

  getMyShifts: async (): Promise<Workshift[]> => {
    try {
      const { data } = await api.get('/workshifts/active');
      return data.workshifts || [];
    } catch {
      return [];
    }
  },

  verifyCode: async (id: number, code: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await api.patch(`/orders/${id}/verify`, { code });
    return data;
  },
};