// ── API ───────────────────────────────────────────────────────────────────────
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API';

// Storage base — strips /NTTI/API to get http://127.0.0.1:8000
// Used for building image URLs: storage/products/abc.jpg
export const STORAGE_BASE = API_URL
  .replace(/\/NTTI\/API\/?$/, '')
  .replace(/\/api\/?$/, '');

// ── Images ────────────────────────────────────────────────────────────────────
export const PLACEHOLDER_IMAGE = '/placeholder.png';

// ── Pagination ────────────────────────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 12;

// ── Order statuses ────────────────────────────────────────────────────────────
export const ORDER_STATUSES = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'canceled',
] as const;

// ── Payment methods ───────────────────────────────────────────────────────────
export const PAYMENT_METHODS = ['COD', 'KHQR', 'ABA'] as const;

// ── Product statuses ──────────────────────────────────────────────────────────
export const PRODUCT_STATUSES = ['active', 'inactive', 'draft'] as const;