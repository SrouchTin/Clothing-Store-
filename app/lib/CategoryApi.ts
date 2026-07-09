import api from './axios';
import type { Category } from '../types/category';

export async function fetchCategories(): Promise<Category[]> {
  const res = await api.get('/Categories');
  return Array.isArray(res.data) ? res.data : res.data.data ?? [];
}

export async function fetchCategory(id: number): Promise<Category> {
  const res = await api.get(`/Categories/${id}`);
  return res.data.data ?? res.data;
}

export async function createCategory(payload: { name: string }): Promise<Category> {
  const res = await api.post('/Categories', payload);
  return res.data.category ?? res.data;
}

export async function updateCategory(id: number, payload: { name: string }): Promise<Category> {
  const res = await api.put(`/Categories/${id}`, payload);
  return res.data.category ?? res.data;
}

export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/Categories/${id}`);
}