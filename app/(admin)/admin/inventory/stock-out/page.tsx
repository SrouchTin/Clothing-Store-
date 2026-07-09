'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowDownCircle, Search, RefreshCw, Loader2, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Badge }     from '@/components/ui/badge';
import { Label }     from '@/components/ui/label';
import { Textarea }  from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import api from '@/app/lib/axios';

type InventoryItem = { variant_id:number; sku:string; product_name:string; size:string|null; color:string|null; stock:number; category:string; };

function Toast({ type, msg, onDismiss }:{ type:'success'|'error'; msg:string; onDismiss:()=>void }) {
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${type==='success'?'bg-emerald-50 border-emerald-200 text-emerald-800':'bg-rose-50 border-rose-200 text-rose-800'}`}>
      {type==='success'?<CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0"/>:<AlertTriangle className="h-4 w-4 text-rose-500 shrink-0"/>}
      {msg}<button onClick={onDismiss}><X className="h-3.5 w-3.5 text-slate-400"/></button>
    </div>
  );
}

export default function StockOutPage() {
  const [items, setItems]       = useState<InventoryItem[]>([]);
  const [filtered, setFiltered] = useState<InventoryItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [toast, setToast]       = useState<{type:'success'|'error';msg:string}|null>(null);
  const [selected, setSelected] = useState<InventoryItem|null>(null);
  const [quantity, setQuantity] = useState('');
  const [note, setNote]         = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState('');

  const showToast = (type:'success'|'error', msg:string) => { setToast({type,msg}); setTimeout(()=>setToast(null),3500); };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await api.get('/Admin/Inventory', { headers: { Authorization: `Bearer ${token}` } });
      const list = Array.isArray(res.data) ? res.data : res.data.data ?? [];
      // Only show items with stock > 0 for stock out
      setItems(list); setFiltered(list.filter((i:InventoryItem) => i.stock > 0));
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => {
    const q = search.toLowerCase();
    const base = items.filter((i:InventoryItem) => i.stock > 0);
    setFiltered(q ? base.filter(i => i.sku.toLowerCase().includes(q) || i.product_name.toLowerCase().includes(q)) : base);
  }, [search, items]);

  const openModal = (item: InventoryItem) => { setSelected(item); setQuantity(''); setNote(''); setFieldError(''); };

  const handleSubmit = async () => {
    const qty = parseInt(quantity);
    if (!quantity || isNaN(qty) || qty < 1) { setFieldError('Enter a valid quantity (min 1).'); return; }
    if (qty > selected!.stock) { setFieldError(`Cannot remove more than current stock (${selected!.stock}).`); return; }
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await api.post('/Admin/Inventory/Stock-Out',
        { variant_id: selected!.variant_id, quantity: qty, note: note.trim()||undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setItems(prev => prev.map(i => i.variant_id === selected!.variant_id ? {...i, stock: res.data.after} : i));
      showToast('success', `-${qty} units removed from ${selected!.sku}. Remaining: ${res.data.after}`);
      setSelected(null);
    } catch (err:any) { showToast('error', err.response?.data?.message || 'Failed.'); }
    finally { setSubmitting(false); }
  };

  const qty = parseInt(quantity) || 0;
  const previewStock = selected ? selected.stock - qty : 0;

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>
      {toast && <Toast type={toast.type} msg={toast.msg} onDismiss={()=>setToast(null)}/>}

      <Dialog open={!!selected} onOpenChange={()=>setSelected(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-black text-slate-900">
              <ArrowDownCircle className="h-5 w-5 text-rose-600"/> Stock Out
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                <p className="text-sm font-bold text-slate-900">{selected.product_name}</p>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-slate-500 bg-white px-2 py-0.5 rounded-lg border border-slate-200">{selected.sku}</code>
                  {selected.size  && <Badge variant="outline" className="text-[10px] font-bold">{selected.size}</Badge>}
                  {selected.color && <Badge variant="outline" className="text-[10px] font-bold">{selected.color}</Badge>}
                </div>
                <p className="text-xs text-slate-500">Current stock: <strong className="text-slate-900">{selected.stock} units</strong></p>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-500">Quantity to Remove *</Label>
                <Input type="number" min="1" max={selected.stock} placeholder="0" value={quantity}
                  onChange={e=>{setQuantity(e.target.value);setFieldError('');}}
                  className="h-11 rounded-xl border-slate-200 text-lg font-bold focus-visible:ring-rose-500"/>
                {quantity && qty > 0 && qty <= selected.stock && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-rose-50 border border-dashed border-rose-200">
                    <span className="text-xs text-rose-600">After: <strong className={previewStock===0?'text-rose-700':previewStock<10?'text-amber-600':'text-emerald-600'}>{previewStock} units</strong></span>
                    <span className="text-xs font-bold text-rose-600">-{quantity}</span>
                  </div>
                )}
                {fieldError && <p className="text-xs text-rose-600 font-semibold flex items-center gap-1"><AlertTriangle className="h-3 w-3"/>{fieldError}</p>}
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-500">Reason (optional)</Label>
                <Textarea placeholder="e.g. Damaged goods, sample, loss..." value={note} onChange={e=>setNote(e.target.value)} rows={2} className="rounded-xl border-slate-200 resize-none text-sm"/>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={()=>setSelected(null)} disabled={submitting} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting||!quantity||previewStock<0}
              className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white gap-2">
              {submitting?<Loader2 className="h-4 w-4 animate-spin"/>:<ArrowDownCircle className="h-4 w-4"/>}
              Confirm Stock Out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <ArrowDownCircle className="h-6 w-6 text-rose-600"/> Stock Out
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">Remove stock — damaged goods, samples, or losses.</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchItems} disabled={loading} className="rounded-xl border-slate-200 font-semibold shrink-0">
            <RefreshCw className={`h-4 w-4 mr-2 ${loading?'animate-spin':''}`}/> Refresh
          </Button>
        </div>
      </div>

      <div className="bg-white border-b border-slate-100 px-8 py-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300 pointer-events-none"/>
            <Input placeholder="Search SKU or product…" value={search} onChange={e=>setSearch(e.target.value)}
              className="pl-9 pr-8 h-9 rounded-xl border-slate-200 placeholder:text-slate-300 focus-visible:ring-slate-900 text-sm"/>
            {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300"><X className="h-3.5 w-3.5"/></button>}
          </div>
          <span className="ml-auto text-xs text-slate-400 font-semibold">{filtered.length} variants with stock</span>
        </div>
      </div>

      <div className="py-6">
        {loading && <div className="flex items-center justify-center py-32 gap-3 text-slate-400"><Loader2 className="h-5 w-5 animate-spin"/><span className="text-sm font-semibold">Loading…</span></div>}
        {!loading && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100">
                  <TableHead className="pl-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Product</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">SKU</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 hidden md:table-cell">Variant</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current Stock</TableHead>
                  <TableHead className="pr-6 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center text-sm text-slate-400">No variants with stock available.</TableCell></TableRow>
                ) : filtered.map(item => (
                  <TableRow key={item.variant_id} className="border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <TableCell className="pl-6 py-3.5">
                      <p className="text-sm font-bold text-slate-900">{item.product_name}</p>
                      <p className="text-[10px] text-slate-400">{item.category}</p>
                    </TableCell>
                    <TableCell className="py-3.5"><code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-mono">{item.sku}</code></TableCell>
                    <TableCell className="py-3.5 hidden md:table-cell">
                      <div className="flex items-center gap-1.5">
                        {item.size  && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{item.size}</Badge>}
                        {item.color && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{item.color}</Badge>}
                        {!item.size && !item.color && <span className="text-xs text-slate-300 italic">—</span>}
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span className={`text-base font-black ${item.stock<10?'text-amber-600':'text-slate-900'}`}>{item.stock}</span>
                      <span className="text-xs text-slate-400 ml-1">units</span>
                    </TableCell>
                    <TableCell className="py-3.5 pr-6 text-right">
                      <Button size="sm" onClick={()=>openModal(item)}
                        className="h-8 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5">
                        <ArrowDownCircle className="h-3.5 w-3.5"/> Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Separator/>
            <div className="px-6 py-3 bg-slate-50/60">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{filtered.length} variants available</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}