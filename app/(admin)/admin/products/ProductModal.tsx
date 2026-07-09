'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Upload, AlertCircle, ImageIcon } from 'lucide-react';
import type { Product, ProductForm, VariantForm, ProductStatus, Category } from './types';
import { createProduct, updateProduct, buildProductFormData } from './ProductApi';

const emptyVariant = (): VariantForm => ({ sku: '', size: '', color: '', price: '', stock: '0' });

const emptyForm = (): ProductForm => ({
  category_id: '',
  name: '',
  description: '',
  base_price: '',
  status: 'draft',
  variants: [emptyVariant()],
  images: [],
});

const STATUS_OPTIONS: { value: ProductStatus; label: string; cls: string }[] = [
  { value: 'active',   label: 'Active',   cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'draft',    label: 'Draft',    cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'inactive', label: 'Inactive', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
];

const API_BASE =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL?.replace('/api', '')) ||
  'http://localhost:8000';

interface ProductModalProps {
  open: boolean;
  product?: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductModal({ open, product, categories, onClose, onSaved }: ProductModalProps) {
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [previews, setPreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<{ id: number; url: string; is_primary: boolean }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isEdit = !!product;

  useEffect(() => {
    if (!open) return;
    if (product) {
      setForm({
        category_id: String(product.category_id),
        name: product.name,
        description: product.description ?? '',
        base_price: String(product.base_price),
        status: product.status,
        variants: product.variants.length
          ? product.variants.map((v) => ({
              sku: v.sku,
              size: v.size ?? '',
              color: v.color ?? '',
              price: String(v.price),
              stock: String(v.inventory?.stock_quantity ?? 0),
            }))
          : [emptyVariant()],
        images: [],
      });
      setExistingImages(
        product.images.map((img) => ({
          id: img.id,
          url: img.image_url.startsWith('http') ? img.image_url : `${API_BASE}/${img.image_url}`,
          is_primary: img.is_primary,
        }))
      );
    } else {
      setForm(emptyForm());
      setExistingImages([]);
    }
    setPreviews([]);
    setError(null);
  }, [product, open]);

  if (!open) return null;

  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const setV = (i: number, k: keyof VariantForm, v: string) =>
    setForm((f) => {
      const vs = [...f.variants];
      vs[i] = { ...vs[i], [k]: v };
      return { ...f, variants: vs };
    });

  const addImages = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    setForm((f) => ({ ...f, images: [...f.images, ...arr] }));
    setPreviews((p) => [...p, ...arr.map((f) => URL.createObjectURL(f))]);
  };

  const removePreview = (i: number) => {
    setForm((f) => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }));
    setPreviews((p) => p.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.category_id) return setError('Please select a category.');
    if (!form.name.trim()) return setError('Product name is required.');
    if (!form.base_price || isNaN(Number(form.base_price))) return setError('Valid base price is required.');
    if (form.variants.some((v) => !v.sku.trim())) return setError('Every variant needs a SKU.');
    try {
      setLoading(true);
      const fd = buildProductFormData(form);
      isEdit && product ? await updateProduct(product.id, fd) : await createProduct(fd);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="relative w-full max-w-3xl my-8 bg-white rounded-2xl shadow-2xl border border-slate-100"
        style={{ fontFamily: "'Figtree', sans-serif" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEdit ? `Editing: ${product?.name}` : 'Fill in details, variants & images'}
            </p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition">
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-8">
          {error && (
            <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Basic Info */}
          <section>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Basic Information</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Product Name</label>
                <input
                  type="text" value={form.name} onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. Classic Polo Shirt"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Category</label>
                <select
                  value={form.category_id} onChange={(e) => set('category_id', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 transition bg-white"
                >
                  <option value="">Select category...</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Base Price ($)</label>
                <input
                  type="number" min="0" step="0.01" value={form.base_price}
                  onChange={(e) => set('base_price', e.target.value)} placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Description</label>
                <textarea
                  rows={3} value={form.description} onChange={(e) => set('description', e.target.value)}
                  placeholder="Describe the product..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 transition resize-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Status</label>
                <div className="flex gap-3">
                  {STATUS_OPTIONS.map((s) => (
                    <button
                      key={s.value} type="button" onClick={() => set('status', s.value)}
                      className={`flex-1 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                        form.status === s.value
                          ? s.cls + ' border-current ring-1 ring-current'
                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Variants */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Variants & Inventory</p>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-3 py-1.5 transition"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-12 gap-2 px-1">
                {['SKU', 'Size', 'Color', 'Price ($)', 'Stock', ''].map((h, i) => (
                  <div key={i} className={`text-[10px] font-black text-slate-400 uppercase tracking-widest ${i===0?'col-span-3':i<=3?'col-span-2':i===4?'col-span-2':'col-span-1'}`}>{h}</div>
                ))}
              </div>
              {form.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-xl p-2 border border-slate-100">
                  <input value={v.sku} onChange={(e) => setV(i,'sku',e.target.value)} placeholder="SKU-001"
                    className="col-span-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 transition" />
                  <input value={v.size} onChange={(e) => setV(i,'size',e.target.value)} placeholder="M"
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 transition" />
                  <input value={v.color} onChange={(e) => setV(i,'color',e.target.value)} placeholder="Black"
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 transition" />
                  <input type="number" min="0" step="0.01" value={v.price} onChange={(e) => setV(i,'price',e.target.value)} placeholder="0.00"
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 transition" />
                  <input type="number" min="0" value={v.stock} onChange={(e) => setV(i,'stock',e.target.value)} placeholder="0"
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 transition" />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_,idx)=>idx!==i) }))}
                    disabled={form.variants.length === 1}
                    className="col-span-1 flex items-center justify-center h-8 w-8 rounded-lg hover:bg-rose-50 hover:text-rose-500 text-slate-300 transition disabled:opacity-30 disabled:pointer-events-none">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Images */}
          <section>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Product Images</p>
            {existingImages.length > 0 && (
              <div className="mb-3">
                <p className="text-xs text-slate-400 mb-2">Current images</p>
                <div className="flex flex-wrap gap-3">
                  {existingImages.map((img) => (
                    <div key={img.id} className="relative">
                      <img src={img.url} alt="" className="h-20 w-20 rounded-xl object-cover border border-slate-200" />
                      {img.is_primary && (
                        <span className="absolute bottom-1 left-1 text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded">PRIMARY</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-8 cursor-pointer hover:border-slate-400 hover:bg-slate-100 transition group"
            >
              <Upload className="h-6 w-6 text-slate-300 group-hover:text-slate-500 transition" />
              <p className="text-xs text-slate-400 font-semibold">Click to upload images</p>
              <p className="text-[10px] text-slate-300">JPEG, PNG — max 2MB each</p>
              <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/jpg"
                className="hidden" onChange={(e) => addImages(e.target.files)} />
            </div>
            {previews.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-3">
                {previews.map((src, i) => (
                  <div key={i} className="relative group">
                    <img src={src} alt="" className="h-20 w-20 rounded-xl object-cover border border-slate-200" />
                    <button type="button" onClick={() => removePreview(i)}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-rose-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <X className="h-3 w-3 text-white" />
                    </button>
                    {i === 0 && existingImages.length === 0 && (
                      <span className="absolute bottom-1 left-1 text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded">PRIMARY</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 border border-slate-200 transition">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="px-6 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition shadow-md shadow-slate-900/10">
              {loading ? (isEdit ? 'Saving...' : 'Publishing...') : (isEdit ? 'Save Changes' : 'Publish Product')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}