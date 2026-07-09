'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Tag, Loader2, CheckCircle2 } from 'lucide-react';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import api from '@/app/lib/axios';

export default function NewCategoryPage() {
  const router = useRouter();

  const [name, setName]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string }>({});

  // ── Auto-generate slug preview from name (backend does the real one) ────────
  const slugPreview = name.trim().toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

  const validate = () => {
    const errs: typeof fieldErrors = {};
    if (!name.trim())              errs.name = 'Category name is required.';
    else if (name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Only send name — backend auto-generates slug via Str::slug()
      await api.post('/Categories', { name: name.trim() }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccess(true);
      setTimeout(() => router.push('/admin/categories'), 1200);
    } catch (err: any) {
      const laravelErrors = err.response?.data?.errors;
      if (laravelErrors?.name) {
        setFieldErrors({ name: laravelErrors.name[0] });
      } else {
        setError(err.response?.data?.message || 'Failed to create category. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2 text-slate-500 hover:text-slate-900 rounded-xl">
          <Link href="/admin/categories">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Categories
          </Link>
        </Button>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Add Category</h1>
        <p className="text-sm text-slate-400 mt-0.5">Slug is auto-generated from the name by the server.</p>
      </div>

      <div className="px-8 py-6">
        <div className="max-w-lg bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">

          {/* Card header */}
          <div className="flex items-center gap-3 px-6 py-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 shrink-0">
              <Tag className="h-4 w-4 text-slate-600" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">Category Details</p>
              <p className="text-xs text-slate-400">Only name is required — slug is generated automatically</p>
            </div>
          </div>

          <Separator />

          {/* Alerts */}
          {error && (
            <div className="mx-6 mt-5 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-600">{error}</div>
          )}
          {success && (
            <div className="mx-6 mt-5 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> Category created! Redirecting…
            </div>
          )}

          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">

            {/* Name input */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Name <span className="text-rose-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g. T-Shirts"
                value={name}
                onChange={(e) => { setName(e.target.value); if (fieldErrors.name) setFieldErrors({}); }}
                disabled={loading || success}
                className={`h-11 rounded-xl text-sm placeholder:text-slate-300 focus-visible:ring-slate-900 ${
                  fieldErrors.name ? 'border-rose-300 bg-rose-50 focus-visible:ring-rose-400' : 'border-slate-200'
                }`}
              />
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">{fieldErrors.name}</p>
              )}
            </div>

            {/* Slug preview — read only, shows what server will generate */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                Slug Preview{' '}
                <span className="text-slate-300 font-normal normal-case tracking-normal">(auto-generated, read-only)</span>
              </label>
              <div className="flex h-11 w-full items-center px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50">
                <code className="text-sm font-mono text-slate-500">
                  {slugPreview || <span className="text-slate-300 font-sans italic text-xs">will appear as you type…</span>}
                </code>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" asChild className="flex-1 h-11 rounded-xl font-bold">
                <Link href="/admin/categories">Cancel</Link>
              </Button>
              <Button type="submit" disabled={loading || success}
                className="flex-1 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 font-bold gap-2 disabled:bg-slate-400">
                {loading  ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</>  :
                 success  ? <><CheckCircle2 className="h-4 w-4" /> Created!</>            :
                 'Create Category'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}