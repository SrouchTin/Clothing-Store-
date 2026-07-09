'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  DollarSign, Users, ShoppingBag, Package,
  TrendingUp, TrendingDown, AlertTriangle,
  RefreshCw, Loader2, ArrowUpRight,
  ClipboardList, CheckCircle2, Clock,
  Truck, XCircle, BarChart3,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Badge }     from '@/components/ui/badge';
import { Button }    from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Card, CardContent, CardHeader, CardTitle,
  CardDescription, CardFooter,
} from '@/components/ui/card';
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
    recent: {
      id: number; order_number: string; customer: string;
      email: string; status: string; total_amount: number;
      items_count: number; created_at: string;
    }[];
  };
  customers: { total: number; new_this_month: number };
  products:  { total: number; active: number; out_of_stock: number; low_stock: number };
  top_products: { id: number; name: string; units_sold: number; revenue: number }[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toNum = (v: any): number => Number(v) || 0;

const fmtFull = (v: any) =>
  `$${toNum(v).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })}`;

const fmt = (v: any) => {
  const n = toNum(v);
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(2)}`;
};

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const getInitials = (name: any): string => {
  if (!name || typeof name !== 'string') return '??';
  return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
};

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, {
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  icon: React.ElementType;
  label: string;
}> = {
  pending:    { variant: 'outline',     icon: Clock,        label: 'Pending'    },
  processing: { variant: 'secondary',   icon: RefreshCw,    label: 'Processing' },
  shipped:    { variant: 'secondary',   icon: Truck,        label: 'Shipped'    },
  delivered:  { variant: 'default',     icon: CheckCircle2, label: 'Delivered'  },
  canceled:   { variant: 'destructive', icon: XCircle,      label: 'Canceled'   },
  completed:  { variant: 'default',     icon: CheckCircle2, label: 'Completed'  },
  cancelled:  { variant: 'destructive', icon: XCircle,      label: 'Cancelled'  },
};

// ─── Chart Configs (exact shadcn/ui pattern) ──────────────────────────────────

// Revenue Bar Chart — blue like shadcn/ui default bar chart
const revenueConfig = {
  revenue: {
    label: 'Revenue',
    color: 'hsl(217 91% 60%)',
  },
} satisfies ChartConfig;

// Order Status Pie Chart — uses var(--chart-1) through var(--chart-5)
const orderPieConfig = {
  pending:    { label: 'Pending',    color: 'var(--chart-1)' },
  processing: { label: 'Processing', color: 'var(--chart-2)' },
  shipped:    { label: 'Shipped',    color: 'var(--chart-3)' },
  delivered:  { label: 'Delivered',  color: 'var(--chart-4)' },
  canceled:   { label: 'Canceled',   color: 'var(--chart-5)' },
} satisfies ChartConfig;

// ─── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, iconCls, bg, subCls }: {
  label: string; value: string; sub: string;
  icon: React.ElementType; iconCls: string; bg: string; subCls?: string;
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
        <p className={`text-xs font-semibold mt-1 ${subCls ?? 'text-muted-foreground'}`}>{sub}</p>
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [data, setData]               = useState<DashboardData | null>(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await api.get('/Admin/Dashboard');
      const raw = res.data;

      setData({
        revenue: {
          total: toNum(raw.revenue?.total),
          today: toNum(raw.revenue?.today),
          month: toNum(raw.revenue?.month),
          chart: (raw.revenue?.chart ?? []).map((c: any) => ({
            date:    String(c.date ?? ''),
            revenue: toNum(c.revenue),
          })),
        },
        orders: {
          total:      toNum(raw.orders?.total),
          pending:    toNum(raw.orders?.pending),
          processing: toNum(raw.orders?.processing),
          shipped:    toNum(raw.orders?.shipped),
          delivered:  toNum(raw.orders?.delivered),
          canceled:   toNum(raw.orders?.canceled),
          recent: (raw.orders?.recent ?? []).map((o: any) => ({
            ...o,
            customer:     String(o.customer ?? o.user?.name ?? 'Customer'),
            order_number: String(o.order_number ?? `#${o.id}`),
            status:       String(o.status ?? 'pending'),
            total_amount: toNum(o.total_amount),
            items_count:  toNum(o.items_count),
          })),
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
          id:         toNum(p.id),
          name:       String(p.name ?? 'Unknown'),
          units_sold: toNum(p.units_sold),
          revenue:    toNum(p.revenue),
        })),
      });

      setLastUpdated(
        new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm font-semibold">Loading dashboard…</span>
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <AlertTriangle className="h-8 w-8 text-destructive" />
      <p className="text-sm font-semibold text-muted-foreground">{error || 'No data'}</p>
      <Button onClick={fetchDashboard} size="sm">
        <RefreshCw className="h-4 w-4 mr-2" /> Try Again
      </Button>
    </div>
  );

  const { revenue, orders, customers, products, top_products } = data;

  // Pie data — each item has fill from CSS var matching the config key
  const orderPieData = [
    { status: 'pending',    label: 'Pending',    value: orders.pending,    fill: 'var(--color-pending)'    },
    { status: 'processing', label: 'Processing', value: orders.processing, fill: 'var(--color-processing)' },
    { status: 'shipped',    label: 'Shipped',    value: orders.shipped,    fill: 'var(--color-shipped)'    },
    { status: 'delivered',  label: 'Delivered',  value: orders.delivered,  fill: 'var(--color-delivered)'  },
    { status: 'canceled',   label: 'Canceled',   value: orders.canceled,   fill: 'var(--color-canceled)'   },
  ].filter((d) => d.value > 0);

  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6"
      style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5" suppressHydrationWarning>
            {lastUpdated ? `Updated ${lastUpdated}` : 'Live store overview'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchDashboard}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* ── Row 1: KPI Stat Cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"   value={fmtFull(revenue.total)}
          sub={`${fmtFull(revenue.today)} today · ${fmtFull(revenue.month)} this month`}
          icon={DollarSign}   iconCls="text-emerald-600" bg="bg-emerald-50"
        />
        <StatCard
          label="Total Orders"    value={String(orders.total)}
          sub={`${orders.pending} pending · ${orders.delivered} delivered`}
          icon={ClipboardList} iconCls="text-blue-600"    bg="bg-blue-50"
        />
        <StatCard
          label="Customers"       value={String(customers.total)}
          sub={`+${customers.new_this_month} new this month`}
          icon={Users}         iconCls="text-violet-600" bg="bg-violet-50"
          subCls={customers.new_this_month > 0 ? 'text-emerald-600' : 'text-muted-foreground'}
        />
        <StatCard
          label="Active Products" value={String(products.active)}
          sub={`${products.out_of_stock} out · ${products.low_stock} low stock`}
          icon={ShoppingBag}   iconCls="text-amber-600"  bg="bg-amber-50"
          subCls={products.out_of_stock > 0 ? 'text-destructive' : 'text-muted-foreground'}
        />
      </div>

      {/* ── Row 2: Revenue Bar Chart + Order Pie Chart ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Revenue — shadcn/ui Bar Chart ── */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Revenue</CardTitle>
            <CardDescription>January - June 2024</CardDescription>
          </CardHeader>
          <CardContent>
            {revenue.chart.length > 0 ? (
              <ChartContainer config={revenueConfig} className="h-[250px] w-full">
                <BarChart
                  accessibilityLayer
                  data={revenue.chart}
                  margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(v) => `$${toNum(v)}`}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        formatter={(value) => fmtFull(value)}
                        indicator="dashed"
                      />
                    }
                  />
                  <Bar
                    dataKey="revenue"
                    fill="var(--color-revenue)"
                    radius={4}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="h-[250px] flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <BarChart3 className="h-10 w-10 opacity-30" />
                <p className="text-xs font-semibold">No revenue data yet</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex-col items-start gap-2 text-sm">
            <div className="flex gap-2 font-medium leading-none">
              Trending up this month <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="leading-none text-muted-foreground">
              {fmtFull(revenue.month)} this month · {fmtFull(revenue.today)} today
            </div>
          </CardFooter>
        </Card>

        {/* ── Order Status — shadcn/ui Pie Chart ── */}
        <Card className="flex flex-col">
          <CardHeader className="items-center pb-0">
            <CardTitle>Order Status</CardTitle>
            <CardDescription>{orders.total} total orders</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pb-0">
            {orderPieData.length > 0 ? (
              <ChartContainer
                config={orderPieConfig}
                className="mx-auto aspect-square max-h-[250px]"
              >
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel nameKey="label" />}
                  />
                  <Pie
                    data={orderPieData}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={2}
                  />
                  <ChartLegend
                    content={<ChartLegendContent nameKey="label" />}
                    className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/3 [&>*]:justify-center"
                  />
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="h-[250px] flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <BarChart3 className="h-10 w-10 opacity-30" />
                <p className="text-xs font-semibold">No orders yet</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex-col gap-2 text-sm pt-4">
            <Separator />
            <div className="w-full space-y-1.5 pt-2">
              {[
                { label: 'Pending',    count: orders.pending,    color: 'bg-[var(--chart-1)]' },
                { label: 'Processing', count: orders.processing, color: 'bg-[var(--chart-2)]' },
                { label: 'Shipped',    count: orders.shipped,    color: 'bg-[var(--chart-3)]' },
                { label: 'Delivered',  count: orders.delivered,  color: 'bg-[var(--chart-4)]' },
                { label: 'Canceled',   count: orders.canceled,   color: 'bg-[var(--chart-5)]' },
              ].map(({ label, count, color }) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${color}`} />
                    <span className="text-muted-foreground">{label}</span>
                  </div>
                  <span className="font-black">{count}</span>
                </div>
              ))}
            </div>
          </CardFooter>
        </Card>
      </div>

      {/* ── Row 3: Recent Orders + Top Products ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Orders */}
        <Card className="lg:col-span-2 p-0 gap-0 overflow-hidden">
          <CardHeader className="px-6 py-5 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>Latest {orders.recent.length} orders</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/orders">
                  View All <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          {orders.recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
              <ClipboardList className="h-10 w-10 opacity-30" />
              <p className="text-xs font-semibold">No orders yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {orders.recent.map((order) => {
                const cfg = STATUS_CFG[order.status] ?? STATUS_CFG['pending'];
                const StatusIcon = cfg.icon;
                return (
                  <div key={order.id}
                    className="flex items-center gap-4 px-6 py-3.5 hover:bg-muted/40 transition-colors">
                    <Avatar className="h-8 w-8 rounded-lg shrink-0">
                      <AvatarFallback className="rounded-lg bg-foreground text-background text-[10px] font-black">
                        {getInitials(order.customer)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold leading-tight truncate">{order.customer}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {order.order_number} · {order.items_count} item{order.items_count !== 1 ? 's' : ''} · {fmtDate(order.created_at)}
                      </p>
                    </div>
                    <Badge variant={cfg.variant} className="gap-1 text-[10px] font-black shrink-0 hidden sm:flex">
                      <StatusIcon className="h-2.5 w-2.5" />
                      {cfg.label}
                    </Badge>
                    <span className="text-sm font-black shrink-0">{fmtFull(order.total_amount)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Top Products */}
        <Card className="p-0 gap-0 overflow-hidden">
          <CardHeader className="px-6 py-5 border-b">
            <CardTitle>Top Products</CardTitle>
            <CardDescription>By units sold · delivered only</CardDescription>
          </CardHeader>
          {top_products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
              <Package className="h-10 w-10 opacity-30" />
              <p className="text-xs font-semibold">No sales data yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {top_products.map((p, i) => (
                <div key={p.id}
                  className="flex items-center gap-3 px-6 py-3.5 hover:bg-muted/40 transition-colors">
                  <span className={`text-xs font-black w-5 shrink-0 ${
                    i === 0 ? 'text-amber-500'
                    : i === 1 ? 'text-muted-foreground'
                    : i === 2 ? 'text-orange-400'
                    : 'text-muted-foreground/40'
                  }`}>
                    #{i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{p.units_sold} units sold</p>
                  </div>
                  <span className="text-xs font-black text-emerald-600 shrink-0">{fmt(p.revenue)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Inventory alerts */}
          {(products.out_of_stock > 0 || products.low_stock > 0) && (
            <>
              <Separator />
              <div className="px-6 py-4 space-y-2">
                {products.out_of_stock > 0 && (
                  <div className="flex items-center justify-between rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="h-3.5 w-3.5 text-destructive" />
                      <span className="text-xs font-bold text-destructive">Out of stock</span>
                    </div>
                    <Link href="/admin/inventory/low-stock">
                      <Badge variant="destructive" className="text-[10px] font-black">
                        {products.out_of_stock} variants
                      </Badge>
                    </Link>
                  </div>
                )}
                {products.low_stock > 0 && (
                  <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      <span className="text-xs font-bold text-amber-700">Low stock</span>
                    </div>
                    <Link href="/admin/inventory/low-stock">
                      <Badge className="bg-amber-500 text-white text-[10px] font-black">
                        {products.low_stock} variants
                      </Badge>
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}