'use client';

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Product } from './types';

interface DeleteDialogProps {
  product: Product | null;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

export default function DeleteDialog({ product, onConfirm, onCancel, loading }: DeleteDialogProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-100 p-8"
        style={{ fontFamily: "'Figtree', sans-serif" }}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 border border-rose-100">
            <AlertTriangle className="h-5 w-5 text-rose-500" />
          </div>
          <button
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>

        <h3 className="text-base font-black text-slate-900 mb-1">Delete Product</h3>
        <p className="text-sm text-slate-500 mb-6 leading-relaxed">
          You&apos;re about to permanently delete{' '}
          <span className="font-bold text-slate-900">{product.name}</span>. This removes all
          variants, inventory, and images. This action cannot be undone.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60 transition shadow-md shadow-rose-900/10"
          >
            {loading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}