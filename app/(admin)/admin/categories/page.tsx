'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus, Pencil, Trash2, Search, Tag,
  Loader2, AlertTriangle, RefreshCw, X, CheckCircle2,
} from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Badge }     from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import api from '@/app/lib/axios';

type Category = {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  created_at: string;
  updated_at: string;
};

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function DeleteModal({ category, onConfirm, onCancel, loading }: {
  category: Category; onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6">
        <button onClick={onCancel} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 shrink-0">
            <Trash2 className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">Delete Category</h3>
            <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone.</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100 mb-5">
          Delete <span className="font-bold text-slate-900">&quot;{category.name}&quot;</span>?
          Products linked to this category may be affected.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel} disabled={loading} className="flex-1 rounded-xl">Cancel</Button>
          <Button onClick={onConfirm} disabled={loading}
            className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {loading ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ type, msg, onDismiss }: { type: 'success' | 'error'; msg: string; onDismiss: () => void }) {
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
      type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
    }`}>
      {type === 'success' ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />}
      {msg}
      <button onClick={onDismiss}><X className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" /></button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function CategoriesPage() {
  const [categories, setCategories]     = useState<Category[]>([]);
  const [filtered, setFiltered]         = useState<Category[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [search, setSearch]             = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast]               = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCategories = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await api.get('/Categories', { headers: { Authorization: `Bearer ${token}` } });
      const list: Category[] = Array.isArray(res.data) ? res.data : res.data.data ?? [];
      setCategories(list);
      setFiltered(list);
    } catch {
      setError('Failed to load categories. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(q
      ? categories.filter(c => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
      : categories
    );
  }, [search, categories]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const token = localStorage.getItem('token');
      await api.delete(`/Categories/${deleteTarget.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setCategories(prev => prev.filter(c => c.id !== deleteTarget.id));
      showToast('success', `"${deleteTarget.name}" deleted successfully.`);
    } catch {
      showToast('error', 'Failed to delete. Category may have linked products.');
    } finally {
      setDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  const fmt = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {toast && <Toast type={toast.type} msg={toast.msg} onDismiss={() => setToast(null)} />}
      {deleteTarget && (
        <DeleteModal category={deleteTarget} onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)} loading={deleteLoading} />
      )}

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Categories</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {loading ? 'Loading…' : `${categories.length} categor${categories.length === 1 ? 'y' : 'ies'} total`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchCategories} disabled={loading}
              className="rounded-xl border-slate-200 text-slate-600 font-semibold">
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" asChild className="rounded-xl bg-slate-900 hover:bg-slate-800 font-bold">
              <Link href="/admin/categories/new">
                <Plus className="h-4 w-4 mr-2" /> Add Category
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ── Search bar ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300 pointer-events-none" />
            <Input
              placeholder="Search by name or slug…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 h-9 rounded-xl border-slate-200 placeholder:text-slate-300 focus-visible:ring-slate-900 text-sm"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="ml-auto text-xs text-slate-400 font-semibold">
            {filtered.length} / {categories.length}
          </span>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="px-8 py-6">

        {loading && (
          <div className="flex items-center justify-center py-32 gap-3 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-semibold">Loading categories…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-400" />
            <p className="text-sm font-semibold text-slate-600">{error}</p>
            <button onClick={fetchCategories} className="text-xs font-bold text-slate-900 underline underline-offset-2">Try again</button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-slate-200 shadow-sm">
              <Tag className="h-7 w-7 text-slate-300" />
            </div>
            <p className="text-sm font-bold text-slate-600">
              {search ? 'No categories match your search.' : 'No categories yet.'}
            </p>
            {!search && (
              <Button size="sm" asChild className="rounded-xl bg-slate-900 hover:bg-slate-800 font-bold mt-1">
                <Link href="/admin/categories/new"><Plus className="h-3.5 w-3.5 mr-2" />Add first category</Link>
              </Button>
            )}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100">
                  <TableHead className="w-12 pl-6 text-[10px] font-black uppercase tracking-widest text-slate-400">#</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Name</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Slug</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 hidden lg:table-cell">Created</TableHead>
                  <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((cat, idx) => (
                  <TableRow key={cat.id} className="border-slate-50 hover:bg-slate-50/70 transition-colors group">

                    {/* # */}
                    <TableCell className="pl-6 py-3 text-xs font-bold text-slate-400">{idx + 1}</TableCell>

                    {/* Name */}
                    <TableCell className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 shrink-0">
                          <Tag className="h-3.5 w-3.5 text-slate-500" />
                        </div>
                        <span className="text-sm font-bold text-slate-900">{cat.name}</span>
                      </div>
                    </TableCell>

                    {/* Slug */}
                    <TableCell className="py-3">
                      <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-mono">
                        {cat.slug}
                      </code>
                    </TableCell>



                    {/* Created */}
                    <TableCell className="py-3 text-xs text-slate-400 hidden lg:table-cell">
                      {fmt(cat.created_at)}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-3 pr-6">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" asChild
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100">
                          <Link href={`/admin/categories/${cat.id}/edit`} title="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon"
                          onClick={() => setDeleteTarget(cat)}
                          className="h-8 w-8 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Separator />
            <div className="px-6 py-3 bg-slate-50/60 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                {filtered.length} of {categories.length} categories
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}