// ─── NTTI Shop — Product API Service ─────────────────────────────────────────

import type { Product, Category, ProductForm } from './types';

// ─── Base URL ─────────────────────────────────────────────────────────────────
// Set in .env.local → NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
// NOTE: use 127.0.0.1 not localhost on Windows to avoid IPv6 issues
function getBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NNTI/API';
  // Strip trailing slash so we never get double slashes
  return url.replace(/\/$/, '');
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

// Parses server error and throws with a readable message
async function handleResponse<T>(res: Response, label: string): Promise<T> {
  if (res.ok) {
    return res.json() as Promise<T>;
  }

  let msg = `HTTP ${res.status}`;
  try {
    const body = await res.json();
    msg = body.message ?? body.error ?? JSON.stringify(body);
  } catch {
    msg = (await res.text().catch(() => '')) || msg;
  }

  // Log exact URL + status so you can see what's wrong in the console
  console.error(`[API] ${label} → ${res.url} returned ${res.status}:`, msg);
  throw new Error(`${label}: HTTP ${res.status} — ${msg}`);
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function fetchCategories(): Promise<Category[]> {
  const url = `${getBaseUrl()}/Categories`;
  console.log('[API] fetchCategories →', url); // shows exact URL in console
  const res = await fetch(url, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleResponse<Category[]>(res, 'fetchCategories');
}

// ─── Products ─────────────────────────────────────────────────────────────────

export async function fetchProducts(): Promise<Product[]> {
  const url = `${getBaseUrl()}/Products`;
  console.log('[API] fetchProducts →', url);
  const res = await fetch(url, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleResponse<Product[]>(res, 'fetchProducts');
}

export async function fetchProduct(id: number): Promise<Product> {
  const res = await fetch(`${getBaseUrl()}/Products/${id}`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleResponse<Product>(res, 'fetchProduct');
}

export async function createProduct(formData: FormData): Promise<Product> {
  const res = await fetch(`${getBaseUrl()}/Products`, {
    method: 'POST',
    headers: authHeaders(), 
    body: formData,
  });
  const data = await handleResponse<{ data: Product }>(res, 'createProduct');
  return data.data;
}

export async function updateProduct(id: number, formData: FormData): Promise<Product> {
  // Laravel PUT does not support multipart → POST + _method spoofing
  formData.append('_method', 'PUT');
  const res = await fetch(`${getBaseUrl()}/Products/${id}`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  const data = await handleResponse<{ data: Product }>(res, 'updateProduct');
  return data.data;
}

export async function deleteProduct(id: number): Promise<void> {
  const res = await fetch(`${getBaseUrl()}/Products/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await handleResponse<unknown>(res, 'deleteProduct');
}

// ─── FormData builder ─────────────────────────────────────────────────────────

export function buildProductFormData(form: ProductForm): FormData {
  const fd = new FormData();
  fd.append('category_id', form.category_id);
  fd.append('name', form.name.trim());
  fd.append('description', form.description);
  fd.append('base_price', form.base_price);
  fd.append('status', form.status);

  form.variants.forEach((v, i) => {
    fd.append(`variants[${i}][sku]`,   v.sku.trim());
    fd.append(`variants[${i}][size]`,  v.size);
    fd.append(`variants[${i}][color]`, v.color);
    fd.append(`variants[${i}][price]`, v.price || form.base_price);
    fd.append(`variants[${i}][stock]`, v.stock);
  });

  form.images.forEach((file) => fd.append('images[]', file));
  return fd;
}