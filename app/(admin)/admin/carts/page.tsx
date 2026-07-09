'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, ShoppingCart, Search, Package,
  Users, DollarSign, ChevronDown, ChevronRight,
  ImageIcon, Trash2,
} from 'lucide-react';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Badge }    from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import api from '@/app/lib/axios';
import type { Cart, CartItem } from './types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toNum = (v: any) => Number(v) || 0;

function fmtMoney(v: any) {
  return `$${toNum(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

const AVATAR_COLORS = ['bg-violet-600', 'bg-sky-600', 'bg-emerald-600', 'bg-rose-600', 'bg-amber-600', 'bg-indigo-600'];
function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API').replace('/NTTI/API', '');

function resolveImg(url: string | undefined) {
  if (!url) return null;
  return url.startsWith('http') ? url : `${API_BASE}/${url}`;
}

// ─── Cart Row (expandable) ────────────────────────────────────────────────────

function CartRow({ cart }: { cart: Cart }) {
  const [open, setOpen] = useState(false);
  const itemCount = cart.items?.length ?? 0;
  const total     = cart.items?.reduce((s, i) => s + toNum(i.subtotal), 0) ?? 0;

  return (
    <>
      <TableRow
        className="cursor-pointer hover:bg-muted/50"
        onClick={() => setOpen((v) => !v)}
      >
        {/* Customer */}
        <TableCell>
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-white text-xs font-black shrink-0 ${avatarColor(cart.user?.name ?? '')}`}>
              {getInitials(cart.user?.name ?? '?')}
            </div>
            <div>
              <p className="text-sm font-bold">{cart.user?.name ?? '—'}</p>
              <p className="text-xs text-muted-foreground">{cart.user?.email ?? ''}</p>
            </div>
          </div>
        </TableCell>

        {/* Items */}
        <TableCell>
          <div className="flex items-center gap-1.5">
            <ShoppingCart className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm font-bold">{itemCount}</span>
            <span className="text-xs text-muted-foreground">item{itemCount !== 1 ? 's' : ''}</span>
          </div>
        </TableCell>

        {/* Total */}
        <TableCell>
          <span className="text-sm font-black">{fmtMoney(total)}</span>
        </TableCell>

        {/* Expand */}
        <TableCell className="text-right">
          {itemCount > 0 && (
            open
              ? <ChevronDown className="h-4 w-4 text-muted-foreground ml-auto" />
              : <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
          )}
        </TableCell>
      </TableRow>

      {/* Expanded items */}
      {open && cart.items?.map((item) => {
        const imgUrl = resolveImg(
          item.product?.images?.find((i) => i.is_primary)?.image_url ??
          item.product?.images?.[0]?.image_url
        );
        return (
          <TableRow key={item.id} className="bg-muted/20 hover:bg-muted/30">
            <TableCell colSpan={4} className="py-2 pl-16">
              <div className="flex items-center gap-3">
                {/* Thumbnail */}
                <div className="h-10 w-10 rounded-lg overflow-hidden bg-muted border shrink-0">
                  {imgUrl
                    ? <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                    : <div className="h-full w-full flex items-center justify-center"><ImageIcon className="h-4 w-4 text-muted-foreground" /></div>
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{item.product?.name ?? `Product #${item.product_variant_id}`}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {item.variant?.sku && (
                      <span className="text-[10px] font-mono text-muted-foreground">{item.variant.sku}</span>
                    )}
                    {item.variant?.size && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-black">{item.variant.size}</Badge>
                    )}
                    {item.variant?.color && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-black">{item.variant.color}</Badge>
                    )}
                  </div>
                </div>

                {/* Qty + Price */}
                <div className="text-right shrink-0">
                  <p className="text-sm font-black">{fmtMoney(item.subtotal)}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {item.quantity} × {fmtMoney(item.variant?.price ?? 0)}
                  </p>
                </div>
              </div>
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminCartPage() {
  const [carts, setCarts]           = useState<Cart[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');

  // ── Load all customer carts via Admin/Customers ───────────────────────────
  // There's no GET /Admin/Carts endpoint — we load customers then their carts
  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);

      // 1. Get all customers
      const customersRes = await api.get('/Admin/Customers');
      const customers: any[] = customersRes.data;

      // 2. For each customer fetch full detail (includes cart if your API returns it)
      // If your API doesn't return cart in customer detail, this will show empty carts
      const cartsData: Cart[] = customers
        .filter((c) => c.cart || c.items)
        .map((c) => ({
          id:      c.cart?.id ?? c.id,
          user_id: c.id,
          items:   c.cart?.items ?? c.items ?? [],
          total:   c.cart?.total ?? 0,
          user:    { id: c.id, name: c.name, email: c.email },
        }));

      setCarts(cartsData);
    } catch (err) {
      console.error('Failed to load carts:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filters ──────────────────────────────────────────────────────────────
  const filtered = carts.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (c.user?.name ?? '').toLowerCase().includes(q) ||
      (c.user?.email ?? '').toLowerCase().includes(q)
    );
  });

  // ── Stats ────────────────────────────────────────────────────────────────
  const totalItems    = carts.reduce((s, c) => s + (c.items?.length ?? 0), 0);
  const totalValue    = carts.reduce((s, c) => s + c.items?.reduce((ss, i) => ss + toNum(i.subtotal), 0), 0);
  const activeCarts   = carts.filter((c) => (c.items?.length ?? 0) > 0).length;

  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Cart Monitor</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Live view of customer carts
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active Carts',  value: activeCarts,        icon: ShoppingCart, cls: 'text-blue-600',    bg: 'bg-blue-50'    },
          { label: 'Total Items',   value: totalItems,         icon: Package,      cls: 'text-violet-600',  bg: 'bg-violet-50'  },
          { label: 'Cart Value',    value: fmtMoney(totalValue), icon: DollarSign, cls: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map(({ label, value, icon: Icon, cls, bg }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <div className={`h-8 w-8 flex items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-4 w-4 ${cls}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer name or email..."
          className="pl-10"
        />
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Cart Value</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading carts...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-20 text-muted-foreground">
                  <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No active carts</p>
                  <p className="text-sm mt-1">
                    {search ? 'Try adjusting your search' : 'No customers have items in their cart'}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((cart) => <CartRow key={cart.id} cart={cart} />)
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}