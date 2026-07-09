'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, Search, RefreshCw, Loader2, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Badge }     from '@/components/ui/badge';
import { Label }     from '@/components/ui/label';
import { Textarea }  from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import api from '@/app/lib/axios';

type InventoryItem = { variant_id:number; sku:string; product_name:string; size:string|null; color:string|null; stock:number; category:string; status:string; };

function Toast({ type, msg, onDismiss }:{ type:'success'|'error'; msg:string; onDismiss:()=>void }) {
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${type==='success'?'bg-emerald-50 border-emerald-200 text-emerald-800':'bg-rose-50 border-rose-200 text-rose-800'}`}>
      {type==='success'?<CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0"/>:<AlertTriangle className="h-4 w-4 text-rose-500 shrink-0"/>}
      {msg}<button onClick={onDismiss}><X className="h-3.5 w-3.5 text-slate-400"/></button>
    </div>
  );
}

export default function AdjustPage() {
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
      setItems(list); setFiltered(list);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(q ? items.filter(i => i.sku.toLowerCase().includes(q) || i.product_name.toLowerCase().includes(q)) : items);
  }, [search, items]);

  const openModal = (item: InventoryItem) => {
    setSelected(item);
    setQuantity(String(item.stock)); // pre-fill with current stock
    setNote(''); setFieldError('');
  };

  const handleSubmit = async () => {
    const qty = parseInt(quantity);
    if (quantity === '' || isNaN(qty) || qty < 0) { setFieldError('Enter a valid quantity (min 0).'); return; }
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await api.post('/Admin/Inventory/Adjust',
        { variant_id: selected!.variant_id, quantity: qty, note: note.trim()||undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setItems(prev => prev.map(i => i.variant_id === selected!.variant_id ? {...i, stock: res.data.after} : i));
      showToast('success', `Stock for ${selected!.sku} adjusted to ${res.data.after} units. (${res.data.difference >= 0 ? '+' : ''}${res.data.difference})`);
      setSelected(null);
    } catch (err:any) { showToast('error', err.response?.data?.message || 'Failed.'); }
    finally { setSubmitting(false); }
  };

  const qty          = parseInt(quantity) || 0;
  const diff         = selected ? qty - selected.stock : 0;
  const diffLabel    = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : 'No change';
  const diffColor    = diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-600' : 'text-slate-400';

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Figtree', sans-serif" }}>
      {toast && <Toast type={toast.type} msg={toast.msg} onDismiss={()=>setToast(null)}/>}

      <Dialog open={!!selected} onOpenChange={()=>setSelected(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-black text-slate-900">
              <SlidersHorizontal className="h-5 w-5 text-blue-600"/> Adjust Stock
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
                <Label className="text-xs font-black uppercase tracking-wider text-slate-500">Set Exact Stock Count *</Label>
                <Input type="number" min="0" placeholder={String(selected.stock)} value={quantity}
                  onChange={e=>{setQuantity(e.target.value);setFieldError('');}}
                  className="h-11 rounded-xl border-slate-200 text-lg font-bold focus-visible:ring-blue-500"/>

                {/* Diff preview */}
                {quantity !== '' && !isNaN(parseInt(quantity)) && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{selected.stock}</span>
                      <span className="text-slate-300 text-xs">→</span>
                      <span className={`text-sm font-black ${qty===0?'text-rose-600':qty<10?'text-amber-600':'text-slate-900'}`}>{qty} units</span>
                    </div>
                    <span className={`text-xs font-black ${diffColor}`}>{diffLabel}</span>
                  </div>
                )}
                {fieldError && <p className="text-xs text-rose-600 font-semibold flex items-center gap-1"><AlertTriangle className="h-3 w-3"/>{fieldError}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-500">Reason (optional)</Label>
                <Textarea placeholder="e.g. Annual stock count correction..." value={note} onChange={e=>setNote(e.target.value)} rows={2} className="rounded-xl border-slate-200 resize-none text-sm"/>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={()=>setSelected(null)} disabled={submitting} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting||quantity===''}
              className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white gap-2">
              {submitting?<Loader2 className="h-4 w-4 animate-spin"/>:<SlidersHorizontal className="h-4 w-4"/>}
              Confirm Adjust
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <SlidersHorizontal className="h-6 w-6 text-blue-600"/> Stock Adjustment
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">Force-set stock to exact count — use after physical stock count.</p>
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
          <span className="ml-auto text-xs text-slate-400 font-semibold">{filtered.length} variants</span>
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
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 hidden lg:table-cell">Status</TableHead>
                  <TableHead className="pr-6 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center text-sm text-slate-400">No variants found.</TableCell></TableRow>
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
                      <span className={`text-base font-black ${item.stock===0?'text-rose-600':item.stock<10?'text-amber-600':'text-slate-900'}`}>{item.stock}</span>
                      <span className="text-xs text-slate-400 ml-1">units</span>
                    </TableCell>
                    <TableCell className="py-3.5 hidden lg:table-cell">
                      <Badge className={`border font-black text-[10px] uppercase tracking-wider ${
                        item.status==='out_of_stock'?'bg-rose-50 text-rose-700 border-rose-200':
                        item.status==='low_stock'?'bg-amber-50 text-amber-700 border-amber-200':
                        'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {item.status==='out_of_stock'?'Out of Stock':item.status==='low_stock'?'Low Stock':'In Stock'}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 pr-6 text-right">
                      <Button size="sm" onClick={()=>openModal(item)}
                        className="h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold gap-1.5">
                        <SlidersHorizontal className="h-3.5 w-3.5"/> Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Separator/>
            <div className="px-6 py-3 bg-slate-50/60">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{filtered.length} of {items.length} variants</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}