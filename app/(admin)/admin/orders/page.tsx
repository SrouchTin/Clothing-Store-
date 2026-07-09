'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Search, ClipboardList, Eye,
  ShoppingBag, TrendingUp, Clock, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import type { Order, OrderStatus } from './types';
import { fetchAdminOrders, fetchOrder } from './OrderApi';
import { getStatusConfig, fmtDate, fmtMoney } from './orderHelpers';
import OrderDrawer from './OrderDrawer';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminOrdersPage() {
  const [orders, setOrders]         = useState<Order[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [activeTab, setActiveTab]   = useState<OrderStatus | 'all'>('all');

  // Drawer
  const [drawerOrder, setDrawerOrder] = useState<Order | null>(null);

  // ── Load ────────────────────────────────────────────────────────────────
  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      setOrders(await fetchAdminOrders());
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Open drawer with full detail ─────────────────────────────────────────
  const openDrawer = async (order: Order) => {
    setDrawerOrder(order); // show basic info immediately
    try {
      const full = await fetchOrder(order.id);
      setDrawerOrder(full);
    } catch { /* keep basic */ }
  };

  // ── Handle status/tracking update from drawer ─────────────────────────────
  const handleOrderUpdated = (updated: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
    setDrawerOrder(updated);
  };

  // ── Filters ──────────────────────────────────────────────────────────────
  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (o.order_number ?? '').toLowerCase().includes(q) ||
      String(o.id).includes(q) ||
      (o.user?.name ?? '').toLowerCase().includes(q) ||
      (o.user?.email ?? '').toLowerCase().includes(q);
    const matchTab = activeTab === 'all' || o.status === activeTab;
    return matchSearch && matchTab;
  });

  // ── Stats ────────────────────────────────────────────────────────────────
  const stats = {
    total:      orders.length,
    pending:    orders.filter((o) => o.status === 'pending').length,
    processing: orders.filter((o) => o.status === 'processing').length,
    completed:  orders.filter((o) => o.status === 'completed').length,
    cancelled:  orders.filter((o) => o.status === 'cancelled').length,
    revenue:    orders
      .filter((o) => o.status === 'completed')
      .reduce((s, o) => s + Number(o.total_amount), 0),
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {orders.length} total orders
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders',   value: stats.total,                    icon: ClipboardList, cls: '' },
          { label: 'Pending',        value: stats.pending,                   icon: Clock,         cls: 'text-amber-600' },
          { label: 'Completed',      value: stats.completed,                 icon: CheckCircle2,  cls: 'text-emerald-600' },
          { label: 'Total Revenue',  value: fmtMoney(stats.revenue),        icon: TrendingUp,    cls: 'text-blue-600' },
        ].map(({ label, value, icon: Icon, cls }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <Icon className={`h-4 w-4 ${cls || 'text-muted-foreground'}`} />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order # or customer..."
            className="pl-10"
          />
        </div>
        {filtered.length !== orders.length && (
          <span className="text-xs text-muted-foreground">
            Showing {filtered.length} of {orders.length}
          </span>
        )}
      </div>

      {/* Status tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="h-auto flex-wrap gap-1 bg-muted/50">
          {[
            { value: 'all',        label: 'All',        count: stats.total },
            { value: 'pending',    label: 'Pending',    count: stats.pending },
            { value: 'processing', label: 'Processing', count: stats.processing },
            { value: 'completed',  label: 'Completed',  count: stats.completed },
            { value: 'cancelled',  label: 'Cancelled',  count: stats.cancelled },
          ].map(({ value, label, count }) => (
            <TabsTrigger key={value} value={value} className="gap-1.5 text-xs font-bold">
              {label}
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-background px-1 text-[10px] font-black">
                {count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading orders...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-20 text-muted-foreground">
                  <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No orders found</p>
                  <p className="text-sm mt-1">
                    {search || activeTab !== 'all' ? 'Try adjusting your filters' : 'No orders yet'}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => {
                const cfg      = getStatusConfig(order.status);
                const StatusIcon = cfg.icon;
                const itemCount = order.items?.length ?? 0;

                return (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => openDrawer(order)}
                  >
                    {/* Order number */}
                    <TableCell>
                      <p className="font-black text-sm font-mono">
                        {order.order_number ?? `#${order.id}`}
                      </p>
                      {order.tracking_number && (
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          📦 {order.tracking_number}
                        </p>
                      )}
                    </TableCell>

                    {/* Customer */}
                    <TableCell>
                      {order.user ? (
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7 rounded-lg shrink-0">
                            <AvatarFallback className="rounded-lg bg-slate-900 text-white text-[10px] font-black">
                              {getInitials(order.user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{order.user.name}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{order.user.email}</p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Guest</span>
                      )}
                    </TableCell>

                    {/* Items */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm font-semibold">{itemCount}</span>
                        <span className="text-xs text-muted-foreground">
                          item{itemCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </TableCell>

                    {/* Total */}
                    <TableCell>
                      <p className="text-sm font-black">{fmtMoney(order.total_amount)}</p>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Badge variant={cfg.variant} className="gap-1 text-[10px] font-black">
                        <StatusIcon className="h-2.5 w-2.5" />
                        {cfg.label}
                      </Badge>
                    </TableCell>

                    {/* Date */}
                    <TableCell>
                      <span className="text-sm text-muted-foreground">{fmtDate(order.created_at)}</span>
                    </TableCell>

                    {/* Actions */}
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openDrawer(order)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Drawer */}
      <OrderDrawer
        order={drawerOrder}
        onClose={() => setDrawerOrder(null)}
        onUpdated={handleOrderUpdated}
      />
    </div>
  );
}