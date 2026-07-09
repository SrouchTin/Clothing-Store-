// ─── NTTI Shop — Order API ────────────────────────────────────────────────────

import type { Order, UpdateStatusPayload } from './types';

function getBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API').replace(/\/$/, '');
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
  console.error(`[OrderApi] ${label} → ${res.url} ${res.status}:`, msg);
  throw new Error(msg);
}

// GET /Admin/Orders  → { success, data: Order[] }
export async function fetchAdminOrders(): Promise<Order[]> {
  const res = await fetch(`${getBaseUrl()}/Admin/Orders`, {
    headers: authHeaders(), cache: 'no-store',
  });
  const json = await handleResponse<{ success: boolean; data: Order[] }>(res, 'fetchAdminOrders');
  return json.data ?? [];
}

// ✅ GET /Admin/Orders/{id}  → { success, data: Order }
// Uses admin endpoint — no user restriction, sees all orders
export async function fetchOrder(id: number): Promise<Order> {
  const res = await fetch(`${getBaseUrl()}/Admin/Orders/${id}`, {
    headers: authHeaders(), cache: 'no-store',
  });
  const json = await handleResponse<{ success: boolean; data: Order }>(res, 'fetchOrder');
  return json.data;
}

// PUT /Orders/{id}/Status  → { message, order: Order }
export async function updateOrderStatus(id: number, payload: UpdateStatusPayload): Promise<Order> {
  const res = await fetch(`${getBaseUrl()}/Orders/${id}/Status`, {
    method: 'PUT',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await handleResponse<{ message: string; order: Order }>(res, 'updateOrderStatus');
  return json.order;
}

// ✅ REMOVED updateOrderTracking — no tracking_number column in your migration