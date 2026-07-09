import api from './axios';
import type { Product } from '../types/product';

// GET /Products
export async function fetchProducts(): Promise<Product[]> {
  const res = await api.get('/Products');
  return Array.isArray(res.data) ? res.data : res.data.data ?? [];
}

// GET /Products/{id}
export async function fetchProduct(id: number): Promise<Product> {
  const res = await api.get(`/Products/${id}`);
  return res.data.data ?? res.data;
}

// POST /Products (admin, multipart)
export async function createProduct(formData: FormData): Promise<Product> {
  const res = await api.post('/Products', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data ?? res.data;
}

// POST /Products/{id} + _method=PUT (admin, multipart)
export async function updateProduct(id: number, formData: FormData): Promise<Product> {
  formData.append('_method', 'PUT');
  const res = await api.post(`/Products/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data ?? res.data;
}

// DELETE /Products/{id} (admin)
export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/Products/${id}`);
}