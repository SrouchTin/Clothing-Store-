// ─── NTTI Shop — Order shared helpers ────────────────────────────────────────

import type { OrderStatus } from './types';
import {
  Clock, Package, CheckCircle2, XCircle, Truck,
} from 'lucide-react';
import React from 'react';

export function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export function fmtDateTime(str: string) {
  return new Date(str).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function fmtMoney(n: number) {
  return `$${Number(n).toFixed(2)}`;
}

// ─── Status config ────────────────────────────────────────────────────────────

export const STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    icon: React.ElementType;
    next: OrderStatus[];          // valid transitions from this status
    color: string;                // for timeline dots etc.
  }
> = {
  pending: {
    label: 'Pending',
    variant: 'outline',
    icon: Clock,
    next: ['processing', 'cancelled'],
    color: 'text-amber-500',
  },
  processing: {
    label: 'Processing',
    variant: 'secondary',
    icon: Package,
    next: ['completed', 'cancelled'],
    color: 'text-blue-500',
  },
  completed: {
    label: 'Completed',
    variant: 'default',
    icon: CheckCircle2,
    next: [],
    color: 'text-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    variant: 'destructive',
    icon: XCircle,
    next: [],
    color: 'text-rose-500',
  },
};

export const FALLBACK_STATUS = {
  label: 'Unknown',
  variant: 'outline' as const,
  icon: Package,
  next: [] as OrderStatus[],
  color: 'text-slate-400',
};

export function getStatusConfig(status: string) {
  return STATUS_CONFIG[status as OrderStatus] ?? FALLBACK_STATUS;
}

export const ALL_STATUSES = Object.keys(STATUS_CONFIG) as OrderStatus[];