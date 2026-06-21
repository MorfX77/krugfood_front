import { api } from './axios';
import type { Shipment, CreateShipmentData } from '../types';

export const shipmentsApi = {
  getAll: async (): Promise<Shipment[]> => {
    const { data } = await api.get('/shipments');
    return data.shipments || [];
  },

  create: async (body: CreateShipmentData): Promise<Shipment> => {
    const { data } = await api.post('/shipments', body);
    return data.shipment;
  },

  update: async (id: number, body: Partial<CreateShipmentData>): Promise<Shipment> => {
    const { data } = await api.patch(`/shipments/${id}`, body);
    return data.shipment;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/shipments/${id}`);
  },
};