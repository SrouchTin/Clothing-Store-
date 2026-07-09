'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingBag,
  Users, ClipboardList, RefreshCw, BarChart3,
  Package, Star, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Button }   from '@/components/ui/button';
import { Badge }    from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import api from '@/app/lib/axios';

// ─── Types ────────────────────────────────────────────────────────────────────

type DashboardData = {
  revenue: {
    total: number; today: number; month: number;
    chart: { date: string; revenue: number }[];
  };
  orders: {
    total: number; pending: number; processing: number;
    shipped: number; delivered: number; canceled: number;
  };
  customers: { total: number; new_this_month: number };
  products:  { total: number; active: number; out_of_stock: number; low_stock: number };
  top_products: { id: number; name: string; units_sold: number; revenue: number }[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toNum = (v: any) => Number(v) || 0;

function fmtMoney(v: any) {
  return `$${toNum(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtShort(v: any) {
  const n = toNum(v);
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(2)}`;
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-border rounded-xl shadow-lg px-3 py-2">
      <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <p className="text-sm font-black">{fmtMoney(payload[0].value)}</p>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, trend, icon: Icon, iconCls, bg,
}: {
  label: string; value: string; sub: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ElementType; iconCls: string; bg: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">
          {label}
        </CardTitle>
        <div className={`h-9 w-9 flex items-center justify-center rounded-xl ${bg}`}>
          <Icon className={`h-4 w-4 ${iconCls}`} />
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-black tracking-tight">{value}</p>
        <div className="flex items-center gap-1.5 mt-1">
          {trend === 'up'   && <ArrowUpRight   className="h-3.5 w-3.5 text-emerald-500" />}
          {trend === 'down' && <ArrowDownRight className="h-3.5 w-3.5 text-rose-500" />}
          <p className={`text-xs font-semibold ${
            trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-rose-600' : 'text-muted-foreground'
          }`}>{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminAnalyticsPage() {
  const [data, setData]         = useState<DashboardData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      const token = localStorage.getItem('token');
      const res = await api.get('/Admin/Dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const raw = res.data;

      // Normalize all numeric fields
      setData({
        revenue: {
          total: toNum(raw.revenue?.total),
          today: toNum(raw.revenue?.today),
          month: toNum(raw.revenue?.month),
          chart: (raw.revenue?.chart ?? []).map((c: any) => ({
            date: c.date, revenue: toNum(c.revenue),
          })),
        },
        orders: {
          total:      toNum(raw.orders?.total),
          pending:    toNum(raw.orders?.pending),
          processing: toNum(raw.orders?.processing),
          shipped:    toNum(raw.orders?.shipped),
          delivered:  toNum(raw.orders?.delivered),
          canceled:   toNum(raw.orders?.canceled),
        },
        customers: {
          total:          toNum(raw.customers?.total),
          new_this_month: toNum(raw.customers?.new_this_month),
        },
        products: {
          total:        toNum(raw.products?.total),
          active:       toNum(raw.products?.active),
          out_of_stock: toNum(raw.products?.out_of_stock),
          low_stock:    toNum(raw.products?.low_stock),
        },
        top_products: (raw.top_products ?? []).map((p: any) => ({
          ...p,
          units_sold: toNum(p.units_sold),
          revenue:    toNum(p.revenue),
        })),
      });
      setLastUpdated(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center gap-3 text-muted-foreground">
        <RefreshCw className="h-5 w-5 animate-spin" />
        <span className="text-sm font-semibold">Loading analytics...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-muted/30 flex flex-col items-center justify-center gap-3">
        <BarChart3 className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-sm font-semibold text-muted-foreground">No data available</p>
        <Button size="sm" variant="outline" onClick={() => load()}>
          <RefreshCw className="h-4 w-4 mr-2" /> Try Again
        </Button>
      </div>
    );
  }

  const { revenue, orders, customers, products, top_products } = data;

  // ── Pie chart data ──────────────────────────────────────────────────────────
  const orderPieData = [
    { name: 'Pending',    value: orders.pending,    color: '#f59e0b' },
    { name: 'Processing', value: orders.processing, color: '#3b82f6' },
    { name: 'Shipped',    value: orders.shipped,    color: '#8b5cf6' },
    { name: 'Delivered',  value: orders.delivered,  color: '#10b981' },
    { name: 'Canceled',   value: orders.canceled,   color: '#f43f5e' },
  ].filter((d) => d.value > 0);

  // ── Product status pie ──────────────────────────────────────────────────────
  const productPieData = [
    { name: 'Active',       value: products.active,       color: '#10b981' },
    { name: 'Out of Stock', value: products.out_of_stock, color: '#f43f5e' },
    { name: 'Low Stock',    value: products.low_stock,    color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  const completionRate = orders.total > 0
    ? ((orders.delivered / orders.total) * 100).toFixed(1)
    : '0';

  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {lastUpdated ? `Updated at ${lastUpdated}` : 'Store performance overview'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* ── Row 1: KPI Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={fmtMoney(revenue.total)}
          sub={`${fmtShort(revenue.month)} this month`}
          trend="up"
          icon={DollarSign} iconCls="text-emerald-600" bg="bg-emerald-50"
        />
        <StatCard
          label="Total Orders"
          value={String(orders.total)}
          sub={`${completionRate}% completion rate`}
          trend={Number(completionRate) > 50 ? 'up' : 'down'}
          icon={ClipboardList} iconCls="text-blue-600" bg="bg-blue-50"
        />
        <StatCard
          label="Total Customers"
          value={String(customers.total)}
          sub={`+${customers.new_this_month} new this month`}
          trend={customers.new_this_month > 0 ? 'up' : 'neutral'}
          icon={Users} iconCls="text-violet-600" bg="bg-violet-50"
        />
        <StatCard
          label="Active Products"
          value={String(products.active)}
          sub={products.out_of_stock > 0 ? `${products.out_of_stock} out of stock` : 'All in stock'}
          trend={products.out_of_stock > 0 ? 'down' : 'up'}
          icon={ShoppingBag} iconCls="text-amber-600" bg="bg-amber-50"
        />
      </div>

      {/* ── Row 2: Revenue Chart + Order Breakdown ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Revenue Area Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-black uppercase tracking-wider">
                  Revenue Trend
                </CardTitle>
                <CardDescription>Last 7 days · delivered orders only</CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1.5 font-black">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                {fmtMoney(revenue.month)} / month
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {revenue.chart.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenue.chart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#0f172a" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="#0f172a" strokeWidth={2.5}
                    fill="url(#revGrad)" dot={false}
                    activeDot={{ r: 4, fill: '#0f172a', strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <BarChart3 className="h-10 w-10 opacity-30" />
                <p className="text-xs font-semibold">No revenue data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Status Pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-black uppercase tracking-wider">Order Status</CardTitle>
            <CardDescription>{orders.total} total orders</CardDescription>
          </CardHeader>
          <CardContent>
            {orderPieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={orderPieData}
                      cx="50%" cy="50%"
                      innerRadius={45} outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {orderPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [v, '']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {orderPieData.map(({ name, value, color }) => (
                    <div key={name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color }} />
                        <span className="text-muted-foreground font-semibold">{name}</span>
                      </div>
                      <span className="font-black">{value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[160px] flex items-center justify-center text-muted-foreground text-xs font-semibold">
                No orders yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Row 3: Top Products Bar + Product Status ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Top Products Bar Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-black uppercase tracking-wider">Top Products</CardTitle>
            <CardDescription>By units sold · delivered orders only</CardDescription>
          </CardHeader>
          <CardContent>
            {top_products.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={top_products.slice(0, 6)}
                    margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category" dataKey="name" width={90}
                      tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                      axisLine={false} tickLine={false}
                      tickFormatter={(v) => v.length > 12 ? v.slice(0, 12) + '…' : v}
                    />
                    <Tooltip
                      formatter={(v, name) => [name === 'units_sold' ? `${v} units` : fmtMoney(v), name === 'units_sold' ? 'Units' : 'Revenue']}
                    />
                    <Bar dataKey="units_sold" fill="#0f172a" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>

                <Separator className="my-4" />

                <div className="space-y-2">
                  {top_products.slice(0, 5).map((p, i) => (
                    <div key={p.id} className="flex items-center gap-3">
                      <span className={`text-xs font-black w-5 shrink-0 ${
                        i === 0 ? 'text-amber-500' : i === 1 ? 'text-slate-400' : i === 2 ? 'text-orange-400' : 'text-muted-foreground'
                      }`}>
                        #{i + 1}
                      </span>
                      <p className="flex-1 text-xs font-semibold truncate">{p.name}</p>
                      <span className="text-xs font-black text-muted-foreground">{p.units_sold} sold</span>
                      <span className="text-xs font-black text-emerald-600">{fmtShort(p.revenue)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[200px] flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Package className="h-10 w-10 opacity-30" />
                <p className="text-xs font-semibold">No sales data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product Status Pie + Inventory Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-black uppercase tracking-wider">Product Status</CardTitle>
            <CardDescription>{products.total} total products</CardDescription>
          </CardHeader>
          <CardContent>
            {productPieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={productPieData}
                      cx="50%" cy="50%"
                      innerRadius={45} outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {productPieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [v, '']} />
                  </PieChart>
                </ResponsiveContainer>

                <div className="space-y-2 mt-2">
                  {productPieData.map(({ name, value, color }) => (
                    <div key={name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color }} />
                        <span className="text-muted-foreground font-semibold">{name}</span>
                      </div>
                      <span className="font-black">{value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[160px] flex items-center justify-center text-muted-foreground text-xs font-semibold">
                No products yet
              </div>
            )}

            {/* Alerts */}
            {(products.out_of_stock > 0 || products.low_stock > 0) && (
              <>
                <Separator className="my-4" />
                <div className="space-y-2">
                  {products.out_of_stock > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                        <span className="text-xs font-bold text-rose-700">Out of stock</span>
                      </div>
                      <Badge variant="destructive" className="text-[10px] font-black">
                        {products.out_of_stock}
                      </Badge>
                    </div>
                  )}
                  {products.low_stock > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Star className="h-3.5 w-3.5 text-amber-500" />
                        <span className="text-xs font-bold text-amber-700">Low stock</span>
                      </div>
                      <Badge className="bg-amber-500 text-white text-[10px] font-black">
                        {products.low_stock}
                      </Badge>
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Row 4: Summary Stats ──────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-black uppercase tracking-wider">Quick Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Revenue Today',    value: fmtMoney(revenue.today),     cls: 'text-emerald-600' },
              { label: 'Revenue This Month', value: fmtMoney(revenue.month),   cls: 'text-emerald-600' },
              { label: 'Pending Orders',   value: String(orders.pending),      cls: orders.pending > 0 ? 'text-amber-600' : '' },
              { label: 'New Customers',    value: `+${customers.new_this_month}`, cls: 'text-violet-600' },
            ].map(({ label, value, cls }) => (
              <div key={label} className="text-center">
                <p className={`text-2xl font-black ${cls}`}>{value}</p>
                <p className="text-xs text-muted-foreground font-semibold mt-1">{label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}