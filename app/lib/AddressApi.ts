import api from './axios';
import type { Address } from '../types/user';

export async function fetchAddresses(): Promise<Address[]> {
  const res = await api.get('/Addresses');
  return res.data.data ?? res.data ?? [];
}

export async function createAddress(payload: Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Address> {
  const res = await api.post('/Addresses', payload);
  return res.data.data ?? res.data;
}

export async function updateAddress(id: number, payload: Partial<Address>): Promise<Address> {
  const res = await api.put(`/Addresses/${id}`, payload);
  return res.data.data ?? res.data;
}

export async function deleteAddress(id: number): Promise<void> {
  await api.delete(`/Addresses/${id}`);
}

export async function setDefaultAddress(id: number): Promise<void> {
  await api.patch(`/Addresses/${id}/Set-Default`);
}