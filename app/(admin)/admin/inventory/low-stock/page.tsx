'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, RefreshCw, Loader2, Package, X, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button }    from '@/components/ui/button';
import { Badge }     from '@/components/ui/badge';
import { Input }     from '@/components/ui/input';
import { Label }     from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import api from '@/app/lib/axios';

type LowStockItem = {
  variant_id: number; sku: string; product_name: string;
  size: string | null; color: string | null; stock: number;
};

function Toast({ type, msg, onDismiss }: { type: 'success'|'error'; msg: string; onDismiss: () => void }) {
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

export default function LowStockPage() {
  const [items, setItems]       = useState<LowStockItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [threshold, setThreshold] = useState('10');
  const [toast, setToast]       = useState<{type:'success'|'error';msg:string}|null>(null);
  const [restockItem, setRestockItem] = useState<LowStockItem | null>(null);
  const [restockQty, setRestockQty]   = useState('');
  const [restockLoading, setRestockLoading] = useState(false);

  const showToast = (type: 'success'|'error', msg: string) => {
    setToast({ type, msg }); setTimeout(() => setToast(null), 3500);
  };

  const fetchLowStock = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await api.get(`/Admin/Inventory/Low-Stock?threshold=${threshold}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch { setError('Failed to load low stock items.'); }
    finally { setLoading(false); }
  }, [threshold]);

  useEffect(() => { fetchLowStock(); }, [fetchLowStock]);

  const handleRestock = async () => {
    if (!restockItem || !restockQty || parseInt(restockQty) < 1) return;
    setRestockLoading(true);
    try {
      const token = localStorage.getItem('token');
      await api.post('/Admin/Inventory/Stock-In', {
        variant_id: restockItem.variant_id,
        quantity: parseInt(restockQty),
        note: 'Restocked from Low Stock alert',
      }, { headers: { Authorization: `Bearer ${token}` } });
      showToast('success', `Restocked ${restockQty} units for ${restockItem.sku}.`);
      setRestockItem(null); setRestockQty('');
      fetchLowStock();
    } catch (err: any) {
      showToast('error', err.response?.data?.message || 'Failed to restock.');
    } finally { setRestockLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>
      {toast && <Toast type={toast.type} msg={toast.msg} onDismiss={() => setToast(null)} />}

      {/* Quick restock modal */}
      <Dialog open={!!restockItem} onOpenChange={() => { setRestockItem(null); setRestockQty(''); }}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-black text-slate-900">
              <ArrowUpCircle className="h-5 w-5 text-emerald-600" /> Quick Restock
            </DialogTitle>
          </DialogHeader>
          {restockItem && (
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <p className="text-sm font-bold text-slate-900">{restockItem.product_name}</p>
                <code className="text-xs text-slate-500 font-mono mt-1 block">{restockItem.sku}</code>
                <p className="text-xs text-amber-600 font-bold mt-2">Current stock: {restockItem.stock} units</p>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-500">Quantity to Add *</Label>
                <Input type="number" min="1" placeholder="0" value={restockQty}
                  onChange={e => setRestockQty(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 text-lg font-bold focus-visible:ring-slate-900" />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRestockItem(null)} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={handleRestock} disabled={restockLoading || !restockQty}
              className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              {restockLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpCircle className="h-4 w-4" />}
              Restock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Header */}
      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <AlertTriangle className="h-6 w-6 text-amber-500" /> Low Stock Alert
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">Variants with stock below threshold — restock them quickly.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Label className="text-xs font-bold text-slate-500 whitespace-nowrap">Threshold:</Label>
              <Input type="number" min="1" value={threshold}
                onChange={e => setThreshold(e.target.value)}
                className="w-16 h-9 rounded-xl border-slate-200 text-sm font-bold text-center focus-visible:ring-slate-900" />
            </div>
            <Button variant="outline" size="sm" onClick={fetchLowStock} disabled={loading}
              className="rounded-xl border-slate-200 font-semibold">
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </div>
        {!loading && (
          <div className="mt-4 flex items-center gap-3">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-black ${
              items.length > 0 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}>
              {items.length > 0
                ? <><AlertTriangle className="h-4 w-4" /> {items.length} variant{items.length !== 1 ? 's' : ''} need restocking</>
                : <><CheckCircle2 className="h-4 w-4" /> All stock levels are healthy!</>}
            </div>
          </div>
        )}
      </div>

      <div className=" py-6">
        {loading && <div className="flex items-center justify-center py-32 gap-3 text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /><span className="text-sm font-semibold">Loading…</span></div>}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-400" />
            <p className="text-sm font-semibold text-slate-600">{error}</p>
            <button onClick={fetchLowStock} className="text-xs font-bold text-slate-900 underline">Try again</button>
          </div>
        )}
        {!loading && !error && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-slate-200 shadow-sm">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            </div>
            <p className="text-sm font-bold text-slate-600">All variants have sufficient stock!</p>
            <p className="text-xs text-slate-400">No items below threshold of {threshold} units.</p>
          </div>
        )}
        {!loading && !error && items.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100">
                  <TableHead className="pl-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Product</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">SKU</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 hidden md:table-cell">Variant</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stock</TableHead>
                  <TableHead className="pr-6 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(item => (
                  <TableRow key={item.variant_id} className="border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <TableCell className="pl-6 py-3.5">
                      <p className="text-sm font-bold text-slate-900">{item.product_name}</p>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-mono">{item.sku}</code>
                    </TableCell>
                    <TableCell className="py-3.5 hidden md:table-cell">
                      <div className="flex items-center gap-1.5">
                        {item.size  && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{item.size}</Badge>}
                        {item.color && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{item.color}</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span className={`text-base font-black ${item.stock === 0 ? 'text-rose-600' : 'text-amber-600'}`}>{item.stock}</span>
                      <span className="text-xs text-slate-400 ml-1">/ {threshold} min</span>
                    </TableCell>
                    <TableCell className="py-3.5 pr-6 text-right">
                      <Button size="sm" onClick={() => setRestockItem(item)}
                        className="h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5">
                        <ArrowUpCircle className="h-3.5 w-3.5" /> Restock
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Separator />
            <div className="px-6 py-3 bg-slate-50/60">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{items.length} items need attention</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}