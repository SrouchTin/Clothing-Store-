'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, RefreshCw, Pencil, Trash2,
  Package, ChevronDown, ImageIcon, X,
  AlertCircle, CheckCircle2, Loader2,
} from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Badge }    from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

import type { Product, ProductStatus, Category } from './types';
import { fetchProducts, fetchCategories, deleteProduct } from './ProductApi';
import ProductModal  from './ProductModal';
import DeleteDialog  from './DeleteDialog';

// ─── Image URL resolver ───────────────────────────────────────────────────────
function getStorageBase(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API';
  return apiUrl.replace(/\/NTTI\/API\/?$/, '').replace(/\/api\/?$/, '');
}
function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${getStorageBase()}/${url.replace(/^\//, '')}`;
}
function primaryImage(p: Product): string | null {
  return resolveImageUrl(
    p.images?.find((i) => i.is_primary)?.image_url ?? p.images?.[0]?.image_url
  );
}
function totalStock(p: Product): number {
  return p.variants?.reduce((s, v) => s + (v.inventory?.stock_quantity ?? 0), 0) ?? 0;
}

// ─── Status badge using shadcn Badge ─────────────────────────────────────────
function StatusBadge({ status }: { status: ProductStatus }) {
  if (status === 'active')
    return <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50 font-black text-[10px] uppercase tracking-wider gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />Active</Badge>;
  if (status === 'draft')
    return <Badge className="bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-50 font-black text-[10px] uppercase tracking-wider gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400 inline-block" />Draft</Badge>;
  return   <Badge className="bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-100 font-black text-[10px] uppercase tracking-wider gap-1"><span className="h-1.5 w-1.5 rounded-full bg-slate-400 inline-block" />Inactive</Badge>;
}

// ─── Stock cell ───────────────────────────────────────────────────────────────
function StockCell({ stock }: { stock: number }) {
  if (stock === 0)
    return <span className="flex items-center gap-1 text-xs font-bold text-rose-600"><AlertCircle className="h-3.5 w-3.5" />Out of stock</span>;
  if (stock < 10)
    return <span className="text-xs font-bold text-amber-600">{stock} <span className="font-normal text-amber-500">(low)</span></span>;
  return <span className="text-sm font-semibold text-slate-700">{stock}</span>;
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="flex flex-col gap-1 bg-white border border-slate-100 rounded-2xl px-5 py-4 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
      <p className={`text-2xl font-black tracking-tight ${accent ?? 'text-slate-900'}`}>{value}</p>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onDismiss }: { msg: string; type: 'success' | 'error'; onDismiss: () => void }) {
  return (
    <div className={`fixed top-5 right-5 z-[100] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
      type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
    }`}>
      {type === 'success'
        ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
        : <AlertCircle  className="h-4 w-4 text-rose-500 shrink-0" />}
      {msg}
      <button onClick={onDismiss} className="ml-1 text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminProductsPage() {
  const [products, setProducts]           = useState<Product[]>([]);
  const [categories, setCategories]       = useState<Category[]>([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [search, setSearch]               = useState('');
  const [statusFilter, setStatusFilter]   = useState<ProductStatus | 'all'>('all');
  const [catFilter, setCatFilter]         = useState<string>('all');
  const [modalOpen, setModalOpen]         = useState(false);
  const [editing, setEditing]             = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget]   = useState<Product | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast]                 = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [imgErrors, setImgErrors]         = useState<Set<number>>(new Set());

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      const [prods, cats] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(prods);
      setCategories(cats);
      setImgErrors(new Set());
    } catch (err: any) {
      showToast(err.message ?? 'Failed to load data.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.variants?.some((v) => v.sku.toLowerCase().includes(q));
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchCat    = catFilter    === 'all' || String(p.category_id) === catFilter;
    return matchSearch && matchStatus && matchCat;
  });

  const activeCount    = products.filter(p => p.status === 'active').length;
  const outOfStock     = products.filter(p => totalStock(p) === 0).length;
  const totalInventory = products.reduce((s, p) => s + totalStock(p), 0);
  const hasFilters     = search || statusFilter !== 'all' || catFilter !== 'all';

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      await deleteProduct(deleteTarget.id);
      showToast(`"${deleteTarget.name}" deleted.`, 'success');
      setDeleteTarget(null);
      load(true);
    } catch {
      showToast('Failed to delete product.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {toast && <Toast msg={toast.msg} type={toast.type} onDismiss={() => setToast(null)} />}

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Products</h1>
            <p className="text-sm text-slate-400 mt-0.5">Manage your clothing catalog, variants, and inventory.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}
              className="rounded-xl border-slate-200 text-slate-600 font-semibold">
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}
              className="rounded-xl bg-slate-900 hover:bg-slate-800 font-bold">
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Stat cards */}
        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <StatCard label="Total Products"  value={products.length} />
            <StatCard label="Active"          value={activeCount}     accent="text-emerald-600" />
            <StatCard label="Total Inventory" value={totalInventory} />
            <StatCard label="Out of Stock"    value={outOfStock}      accent={outOfStock > 0 ? 'text-rose-600' : 'text-slate-900'} />
          </div>
        )}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-3">
        <div className="flex items-center gap-3 flex-wrap">

          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or SKU…"
              className="pl-9 pr-8 h-9 rounded-xl border-slate-200 text-sm placeholder:text-slate-300 focus-visible:ring-slate-900"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Status */}
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-[130px] h-9 rounded-xl border-slate-200 text-xs font-bold text-slate-600 focus:ring-slate-900">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all"      className="text-xs font-semibold">All Status</SelectItem>
              <SelectItem value="active"   className="text-xs font-semibold">Active</SelectItem>
              <SelectItem value="draft"    className="text-xs font-semibold">Draft</SelectItem>
              <SelectItem value="inactive" className="text-xs font-semibold">Inactive</SelectItem>
            </SelectContent>
          </Select>

          {/* Category */}
          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="w-[150px] h-9 rounded-xl border-slate-200 text-xs font-bold text-slate-600 focus:ring-slate-900">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all" className="text-xs font-semibold">All Categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={String(c.id)} className="text-xs font-semibold">{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm"
              onClick={() => { setSearch(''); setStatusFilter('all'); setCatFilter('all'); }}
              className="h-9 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900">
              <X className="h-3.5 w-3.5 mr-1" /> Clear
            </Button>
          )}

          <span className="ml-auto text-xs text-slate-400 font-semibold">
            {filtered.length} / {products.length} products
          </span>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="py-6">

        {loading && (
          <div className="flex items-center justify-center py-32 gap-3 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-semibold">Loading products…</span>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-slate-200 shadow-sm">
              <Package className="h-7 w-7 text-slate-300" />
            </div>
            <p className="text-sm font-bold text-slate-600">
              {hasFilters ? 'No products match your filters.' : 'No products yet.'}
            </p>
            {!hasFilters
              ? <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }} className="rounded-xl bg-slate-900 hover:bg-slate-800 font-bold mt-1"><Plus className="h-3.5 w-3.5 mr-2" />Add your first product</Button>
              : <button onClick={() => { setSearch(''); setStatusFilter('all'); setCatFilter('all'); }} className="text-xs font-bold text-slate-900 underline underline-offset-2">Clear filters</button>
            }
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100">
                  <TableHead className="w-[72px] text-[10px] font-black uppercase tracking-widest text-slate-400 pl-6">Image</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Product</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Category</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Price</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Variants</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stock</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</TableHead>
                  <TableHead className="w-[80px] text-right text-[10px] font-black uppercase tracking-widest text-slate-400 pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.map((p) => {
                  const imgUrl    = primaryImage(p);
                  const stock     = totalStock(p);
                  const hasImgErr = imgErrors.has(p.id);

                  return (
                    <TableRow
                      key={p.id}
                      className="border-slate-50 hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Image */}
                      <TableCell className="pl-6 py-3">
                        <div className="h-11 w-11 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          {imgUrl && !hasImgErr ? (
                            <img
                              src={imgUrl}
                              alt={p.name}
                              className="h-full w-full object-cover"
                              onError={() => setImgErrors(prev => new Set(prev).add(p.id))}
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-slate-300" />
                          )}
                        </div>
                      </TableCell>

                      {/* Product name + SKUs */}
                      <TableCell className="py-3">
                        <p className="text-sm font-bold text-slate-900 leading-tight">{p.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                          {p.variants?.map(v => v.sku).join(' · ') || '—'}
                        </p>
                      </TableCell>

                      {/* Category */}
                      <TableCell className="py-3">
                        <span className="text-sm text-slate-600 font-medium">
                          {p.category?.name ?? <span className="text-slate-300 italic text-xs">None</span>}
                        </span>
                      </TableCell>

                      {/* Price */}
                      <TableCell className="py-3">
                        <span className="text-sm font-black text-slate-900">
                          ${Number(p.base_price).toFixed(2)}
                        </span>
                      </TableCell>

                      {/* Variants */}
                      <TableCell className="py-3">
                        <Badge variant="outline" className="text-[10px] font-black text-blue-600 border-blue-200 bg-blue-50">
                          {p.variants?.length ?? 0} var.
                        </Badge>
                      </TableCell>

                      {/* Stock */}
                      <TableCell className="py-3">
                        <StockCell stock={stock} />
                      </TableCell>

                      {/* Status — its own column now */}
                      <TableCell className="py-3">
                        <StatusBadge status={p.status} />
                      </TableCell>
                      
                      {/* Actions */}
                      <TableCell className="py-3 pr-6">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon"
                            onClick={() => { setEditing(p); setModalOpen(true); }}
                            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon"
                            onClick={() => setDeleteTarget(p)}
                            className="h-8 w-8 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* Footer */}
            <Separator />
            <div className="px-6 py-3 flex items-center justify-between bg-slate-50/60">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                {filtered.length} of {products.length} products
              </span>
              {refreshing && (
                <span className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
                  <Loader2 className="h-3 w-3 animate-spin" /> Refreshing…
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <ProductModal
        open={modalOpen}
        product={editing}
        categories={categories}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSaved={() => {
          load(true);
          showToast(editing ? 'Product updated.' : 'Product published!', 'success');
        }}
      />
      <DeleteDialog
        product={deleteTarget}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteLoading}
      />
    </div>
  );
}