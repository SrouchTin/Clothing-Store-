'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Plus, Trash2, Upload, X,
  AlertCircle, CheckCircle2, Loader2, ImageIcon,
} from 'lucide-react';
import type { ProductStatus, VariantForm, Category } from '../types';
import { fetchCategories, buildProductFormData, createProduct } from '../ProductApi';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProductForm {
  category_id: string;
  name: string;
  description: string;
  base_price: string;
  status: ProductStatus;
  variants: VariantForm[];
  images: File[];
}

const emptyVariant = (): VariantForm => ({
  sku: '', size: '', color: '', price: '', stock: '0',
});

const defaultForm = (): ProductForm => ({
  category_id: '',
  name: '',
  description: '',
  base_price: '',
  status: 'draft',
  variants: [emptyVariant()],
  images: [],
});

// ─── Status Pill ──────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<ProductStatus, { label: string; active: string; idle: string }> = {
  active:   { label: 'Active',   active: 'bg-emerald-600 text-white border-emerald-600', idle: 'bg-white text-slate-500 border-slate-200 hover:border-emerald-300' },
  draft:    { label: 'Draft',    active: 'bg-amber-500 text-white border-amber-500',     idle: 'bg-white text-slate-500 border-slate-200 hover:border-amber-300' },
  inactive: { label: 'Inactive', active: 'bg-slate-700 text-white border-slate-700',     idle: 'bg-white text-slate-500 border-slate-200 hover:border-slate-400' },
};

// ─── Small reusable input ─────────────────────────────────────────────────────

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-600 mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 ' +
  'placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition';

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CreateProductPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm]           = useState<ProductForm>(defaultForm());
  const [categories, setCategories] = useState<Category[]>([]);
  const [previews, setPreviews]   = useState<string[]>([]);
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [loading, setLoading]     = useState(false);
  const [success, setSuccess]     = useState(false);
  const [apiError, setApiError]   = useState<string | null>(null);
  const [catsLoading, setCatsLoading] = useState(true);

  // Load categories on mount
  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((e) => setApiError('Could not load categories: ' + e.message))
      .finally(() => setCatsLoading(false));
  }, []);

  // ── Field helpers ────────────────────────────────────────────────────────
  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => { const n = { ...e }; delete n[k]; return n; });
  };

  const setVariant = (i: number, k: keyof VariantForm, v: string) => {
    setForm((f) => {
      const vs = [...f.variants];
      vs[i] = { ...vs[i], [k]: v };
      return { ...f, variants: vs };
    });
    setErrors((e) => { const n = { ...e }; delete n[`variant_${i}_${k}`]; return n; });
  };

  const addVariant = () =>
    setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }));

  const removeVariant = (i: number) =>
    setForm((f) => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }));

  const addImages = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    setForm((f) => ({ ...f, images: [...f.images, ...arr] }));
    setPreviews((p) => [...p, ...arr.map((f) => URL.createObjectURL(f))]);
  };

  const removeImage = (i: number) => {
    setForm((f) => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }));
    setPreviews((p) => p.filter((_, idx) => idx !== i));
  };

  // ── Validation ───────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.category_id)              e.category_id = 'Please select a category';
    if (!form.name.trim())              e.name        = 'Product name is required';
    if (!form.base_price || isNaN(Number(form.base_price)) || Number(form.base_price) < 0)
                                        e.base_price  = 'Enter a valid price';
    form.variants.forEach((v, i) => {
      if (!v.sku.trim()) e[`variant_${i}_sku`] = 'SKU required';
      if (v.stock === '' || isNaN(Number(v.stock))) e[`variant_${i}_stock`] = 'Stock required';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    try {
      setLoading(true);
      const fd = buildProductFormData(form);
      await createProduct(fd);
      setSuccess(true);
      setTimeout(() => router.push('/admin/products'), 1500);
    } catch (err: any) {
      setApiError(err.message ?? 'Something went wrong. Check the console for details.');
    } finally {
      setLoading(false);
    }
  };

  // ── Success screen ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center" style={{ fontFamily: "'Figtree', sans-serif" }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Product Published!</h2>
          <p className="text-sm text-slate-400">Redirecting to products list...</p>
        </div>
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-8 py-4">
        <div className="flex items-center justify-between max-w-full mx-auto">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 transition"
            >
              <ArrowLeft className="h-4 w-4 text-slate-500" />
            </button>
            <div>
              <h1 className="text-lg font-black text-slate-900 leading-none">New Product</h1>
              <p className="text-xs text-slate-400 mt-0.5">Fill in all required fields then publish</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-product-form"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-60 transition shadow-md shadow-slate-900/10"
            >
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Publishing...</>
              ) : (
                'Publish Product'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <form id="create-product-form" onSubmit={handleSubmit}>
        <div className="max-w-full mx-auto py-8 grid grid-cols-3 gap-6">

          {/* ── Left column (2/3) ─────────────────────────────────────── */}
          <div className="col-span-2 space-y-6">

            {/* API error banner */}
            {apiError && (
              <div className="flex items-start gap-3 rounded-2xl bg-rose-50 border border-rose-100 px-5 py-4">
                <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-rose-700">Failed to publish</p>
                  <p className="text-xs text-rose-500 mt-0.5">{apiError}</p>
                </div>
              </div>
            )}

            {/* Card: Basic Details */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Product Details</h2>

              <Field label="Product Name *" error={errors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. Classic Polo Shirt"
                  className={inputCls + (errors.name ? ' border-rose-300 ring-1 ring-rose-300' : '')}
                />
              </Field>

              <Field label="Description">
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Describe this product — material, fit, style..."
                  className={inputCls + ' resize-none'}
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Base Price ($) *" error={errors.base_price}>
                  <input
                    type="number" min="0" step="0.01"
                    value={form.base_price}
                    onChange={(e) => set('base_price', e.target.value)}
                    placeholder="0.00"
                    className={inputCls + (errors.base_price ? ' border-rose-300 ring-1 ring-rose-300' : '')}
                  />
                </Field>

                <Field label="Category *" error={errors.category_id}>
                  <select
                    value={form.category_id}
                    onChange={(e) => set('category_id', e.target.value)}
                    disabled={catsLoading}
                    className={inputCls + ' bg-white' + (errors.category_id ? ' border-rose-300 ring-1 ring-rose-300' : '')}
                  >
                    <option value="">{catsLoading ? 'Loading...' : 'Select category...'}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            {/* Card: Variants */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Variants & Inventory</h2>
                  <p className="text-xs text-slate-400 mt-1">Add one row per size/color combination</p>
                </div>
                <button
                  type="button"
                  onClick={addVariant}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Row
                </button>
              </div>

              {/* Column headers */}
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_36px] gap-2 mb-2 px-1">
                {['SKU *', 'Size', 'Color', 'Price ($)', 'Stock *', ''].map((h, i) => (
                  <p key={i} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{h}</p>
                ))}
              </div>

              <div className="space-y-2">
                {form.variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_36px] gap-2 items-start">
                    <div>
                      <input
                        value={v.sku}
                        onChange={(e) => setVariant(i, 'sku', e.target.value)}
                        placeholder="POLO-BLK-M"
                        className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition ${errors[`variant_${i}_sku`] ? 'border-rose-300' : 'border-slate-200'}`}
                      />
                      {errors[`variant_${i}_sku`] && <p className="text-[10px] text-rose-500 mt-0.5">{errors[`variant_${i}_sku`]}</p>}
                    </div>
                    <input
                      value={v.size}
                      onChange={(e) => setVariant(i, 'size', e.target.value)}
                      placeholder="M"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition"
                    />
                    <input
                      value={v.color}
                      onChange={(e) => setVariant(i, 'color', e.target.value)}
                      placeholder="Black"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition"
                    />
                    <input
                      type="number" min="0" step="0.01"
                      value={v.price}
                      onChange={(e) => setVariant(i, 'price', e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition"
                    />
                    <div>
                      <input
                        type="number" min="0"
                        value={v.stock}
                        onChange={(e) => setVariant(i, 'stock', e.target.value)}
                        placeholder="0"
                        className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition ${errors[`variant_${i}_stock`] ? 'border-rose-300' : 'border-slate-200'}`}
                      />
                      {errors[`variant_${i}_stock`] && <p className="text-[10px] text-rose-500 mt-0.5">{errors[`variant_${i}_stock`]}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeVariant(i)}
                      disabled={form.variants.length === 1}
                      className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-rose-50 hover:text-rose-500 text-slate-300 transition disabled:opacity-20 disabled:pointer-events-none"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Card: Images */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-5">Product Images</h2>

              {/* Drop zone */}
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); addImages(e.dataTransfer.files); }}
                className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-10 cursor-pointer hover:border-slate-400 hover:bg-slate-100 transition-all group"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 group-hover:border-slate-300 transition">
                  <Upload className="h-5 w-5 text-slate-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-600">Drop images here or click to browse</p>
                  <p className="text-xs text-slate-400 mt-1">JPEG, PNG — max 2MB each · First image becomes primary</p>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/jpg"
                  className="hidden"
                  onChange={(e) => addImages(e.target.files)}
                />
              </div>

              {/* Previews */}
              {previews.length > 0 && (
                <div className="mt-4 grid grid-cols-5 gap-3">
                  {previews.map((src, i) => (
                    <div key={i} className="relative group aspect-square">
                      <img src={src} alt="" className="h-full w-full rounded-xl object-cover border border-slate-200" />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-rose-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow"
                      >
                        <X className="h-3 w-3 text-white" />
                      </button>
                      {i === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded-md">
                          PRIMARY
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Right column (1/3) ────────────────────────────────────── */}
          <div className="col-span-1 space-y-6">

            {/* Status card */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Publish Status</h2>
              <div className="space-y-2">
                {(Object.entries(STATUS_CONFIG) as [ProductStatus, typeof STATUS_CONFIG[ProductStatus]][]).map(([val, cfg]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => set('status', val)}
                    className={`w-full rounded-xl border px-4 py-3 text-sm font-bold text-left transition-all ${form.status === val ? cfg.active : cfg.idle}`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`inline-block h-2 w-2 rounded-full ${form.status === val ? 'bg-white/70' : 'bg-slate-300'}`} />
                      {cfg.label}
                    </span>
                    <span className={`text-xs font-normal mt-0.5 block ${form.status === val ? 'opacity-80' : 'text-slate-400'}`}>
                      {val === 'active' ? 'Visible to customers' : val === 'draft' ? 'Hidden, work in progress' : 'Disabled / unlisted'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Summary card */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Summary</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Variants</span>
                  <span className="font-bold text-slate-900">{form.variants.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Total stock</span>
                  <span className="font-bold text-slate-900">
                    {form.variants.reduce((s, v) => s + (parseInt(v.stock) || 0), 0)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Images</span>
                  <span className="font-bold text-slate-900">{previews.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Base price</span>
                  <span className="font-bold text-slate-900">
                    {form.base_price ? `$${Number(form.base_price).toFixed(2)}` : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Checklist</h2>
              <div className="space-y-2.5">
                {[
                  { label: 'Product name',  done: !!form.name.trim() },
                  { label: 'Category',      done: !!form.category_id },
                  { label: 'Base price',    done: !!form.base_price && !isNaN(Number(form.base_price)) },
                  { label: 'At least 1 variant', done: form.variants.every((v) => !!v.sku.trim()) },
                  { label: 'Product image', done: previews.length > 0 },
                ].map(({ label, done }) => (
                  <div key={label} className="flex items-center gap-2.5 text-sm">
                    <div className={`h-4 w-4 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                      {done && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
                    </div>
                    <span className={done ? 'text-slate-700 font-medium' : 'text-slate-400'}>{label}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </form>
    </div>
  );
}