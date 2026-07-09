// ─── NTTI Shop — Customer API ─────────────────────────────────────────────────
// GET    /Admin/Customers
// GET    /Admin/Customers/{id}
// DELETE /Admin/Customers/{id}

import type { Customer } from './types';

function getBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/$/, '');
}

function authHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response, label: string): Promise<T> {
  if (res.ok) return res.json() as Promise<T>;
  let msg = `HTTP ${res.status}`;
  try {
    const body = await res.json();
    msg = body.message ?? body.error ?? JSON.stringify(body);
  } catch {
    msg = (await res.text().catch(() => '')) || msg;
  }
  console.error(`[CustomerApi] ${label} → ${res.url} ${res.status}:`, msg);
  throw new Error(msg);
}

export async function fetchCustomers(): Promise<Customer[]> {
  const url = `${getBaseUrl()}/Admin/Customers`;
  console.log('[CustomerApi] fetchCustomers →', url);
  const res = await fetch(url, { headers: authHeaders(), cache: 'no-store' });
  return handleResponse<Customer[]>(res, 'fetchCustomers');
}

export async function fetchCustomer(id: number): Promise<Customer> {
  const res = await fetch(`${getBaseUrl()}/Admin/Customers/${id}`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleResponse<Customer>(res, 'fetchCustomer');
}

export async function deleteCustomer(id: number): Promise<void> {
  const res = await fetch(`${getBaseUrl()}/Admin/Customers/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await handleResponse<unknown>(res, 'deleteCustomer');
}