import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { STORAGE_BASE, PLACEHOLDER_IMAGE } from './constants';

// ── shadcn cn() helper ────────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Image URL resolver ────────────────────────────────────────────────────────
// Converts relative storage paths to full URLs
// e.g. "storage/products/abc.jpg" → "http://127.0.0.1:8000/storage/products/abc.jpg"
export function resolveImageUrl(url?: string | null): string {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${STORAGE_BASE}/${url.replace(/^\//, '')}`;
}

// ── Currency formatter ────────────────────────────────────────────────────────
export function formatPrice(value: number | string | null | undefined): string {
  const num = Number(value) || 0;
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// ── Short price (e.g. $1.2k) ─────────────────────────────────────────────────
export function formatPriceShort(value: number): string {
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${value.toFixed(2)}`;
}

// ── Date formatter ────────────────────────────────────────────────────────────
export function formatDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }
): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', options);
}

// ── Time ago ──────────────────────────────────────────────────────────────────
export function timeAgo(dateStr: string): string {
  const now  = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ── Initials ──────────────────────────────────────────────────────────────────
export function getInitials(name?: string | null): string {
  if (!name) return '??';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ── Slug builder ──────────────────────────────────────────────────────────────
export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

// ── Stock status ──────────────────────────────────────────────────────────────
export function getStockStatus(qty: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (qty === 0) return 'out_of_stock';
  if (qty < 10)  return 'low_stock';
  return 'in_stock';
}

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export function setToken(token: string): void {
  localStorage.setItem('token', token);
}

export function removeToken(): void {
  localStorage.removeItem('token');
}

// ── Truncate text ─────────────────────────────────────────────────────────────
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}