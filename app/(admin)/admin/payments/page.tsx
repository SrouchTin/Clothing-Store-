'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Search, CreditCard, CheckCircle2,
  Clock, XCircle, RotateCcw, ChevronDown,
  TrendingUp, DollarSign, Hash,
} from 'lucide-react';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Badge }    from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import type { Payment, PaymentStatus } from './types';
import { fetchPayments, fetchPaymentByOrder } from './PaymentApi';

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

function fmtDateTime(str: string) {
  return new Date(str).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  icon: React.ElementType;
  cls: string;
}> = {
  paid:     { label: 'Paid',     variant: 'default',     icon: CheckCircle2, cls: 'text-emerald-600' },
  pending:  { label: 'Pending',  variant: 'outline',     icon: Clock,        cls: 'text-amber-600'   },
  failed:   { label: 'Failed',   variant: 'destructive', icon: XCircle,      cls: 'text-rose-600'    },
  refunded: { label: 'Refunded', variant: 'secondary',   icon: RotateCcw,    cls: 'text-slate-600'   },
};
const FALLBACK_STATUS = { label: 'Unknown', variant: 'outline' as const, icon: CreditCard, cls: 'text-slate-400' };

function getStatus(s: string) { return STATUS_CONFIG[s?.toLowerCase()] ?? FALLBACK_STATUS; }

// ─── Method badge ─────────────────────────────────────────────────────────────

const METHOD_LABELS: Record<string, string> = {
  cash:          'Cash',
  card:          'Card',
  bank_transfer: 'Bank Transfer',
  aba:           'ABA',
  wing:          'Wing',
  acleda:        'ACLEDA',
};

function MethodBadge({ method }: { method: string }) {
  const label = METHOD_LABELS[method?.toLowerCase()] ?? method ?? '—';
  return (
    <Badge variant="secondary" className="text-[10px] font-black uppercase tracking-wider">
      {label}
    </Badge>
  );
}

// ─── Detail Dialog ────────────────────────────────────────────────────────────

function PaymentDetailDialog({
  payment,
  onClose,
}: {
  payment: Payment | null;
  onClose: () => void;
}) {
  if (!payment) return null;
  const cfg = getStatus(payment.status);
  const StatusIcon = cfg.icon;

  return (
    <Dialog open={!!payment} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-black">Payment #{payment.id}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Status + Amount hero */}
          <div className="flex items-center justify-between rounded-xl bg-muted/40 border px-4 py-4">
            <div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Amount</p>
              <p className="text-2xl font-black">{fmtMoney(payment.amount)}</p>
            </div>
            <Badge variant={cfg.variant} className="gap-1.5 font-black text-xs px-3 py-1.5">
              <StatusIcon className="h-3.5 w-3.5" />
              {cfg.label}
            </Badge>
          </div>

          <Separator />

          {/* Details grid */}
          <div className="space-y-3">
            {[
              { label: 'Payment ID',    value: `#${payment.id}` },
              { label: 'Order ID',      value: `#${payment.order_id}` },
              { label: 'Customer',      value: payment.customer },
              { label: 'Method',        value: METHOD_LABELS[payment.payment_method?.toLowerCase()] ?? payment.payment_method },
              { label: 'Transaction',   value: payment.transaction_id ?? '—' },
              { label: 'Date',          value: fmtDateTime(payment.created_at) },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-muted-foreground font-semibold">{label}</span>
                <span className="font-black text-right max-w-[180px] truncate">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPaymentsPage() {
  const [payments, setPayments]         = useState<Payment[]>([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [selected, setSelected]         = useState<Payment | null>(null);

  // ── Load ────────────────────────────────────────────────────────────────────
  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      setPayments(await fetchPayments());
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Derived stats ────────────────────────────────────────────────────────────
  const totalRevenue  = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + toNum(p.amount), 0);
  const totalPaid     = payments.filter((p) => p.status === 'paid').length;
  const totalPending  = payments.filter((p) => p.status === 'pending').length;
  const totalFailed   = payments.filter((p) => p.status === 'failed').length;
  const totalRefunded = payments.filter((p) => p.status === 'refunded').length;

  // Unique methods for filter dropdown
  const allMethods = Array.from(new Set(payments.map((p) => p.payment_method).filter(Boolean)));

  // ── Filters ──────────────────────────────────────────────────────────────────
  const filtered = payments.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      p.customer.toLowerCase().includes(q) ||
      String(p.order_id).includes(q) ||
      String(p.id).includes(q) ||
      (p.transaction_id ?? '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchMethod = methodFilter === 'all' || p.payment_method === methodFilter;
    return matchSearch && matchStatus && matchMethod;
  });

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {payments.length} total · {fmtMoney(totalRevenue)} collected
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
          { label: 'Total Collected', value: fmtMoney(totalRevenue), icon: DollarSign,  cls: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Paid',            value: totalPaid,              icon: CheckCircle2, cls: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Pending',         value: totalPending,           icon: Clock,        cls: 'text-amber-600',   bg: 'bg-amber-50'   },
          { label: 'Failed',          value: totalFailed,            icon: XCircle,      cls: 'text-rose-600',    bg: 'bg-rose-50'    },
        ].map(({ label, value, icon: Icon, cls, bg }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <div className={`h-8 w-8 flex items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-4 w-4 ${cls}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, order ID, transaction..."
            className="pl-10"
          />
        </div>

        {/* Status filter */}
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>

        {/* Method filter */}
        <Select value={methodFilter} onValueChange={setMethodFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Methods" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Methods</SelectItem>
            {allMethods.map((m) => (
              <SelectItem key={m} value={m}>
                {METHOD_LABELS[m?.toLowerCase()] ?? m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {filtered.length !== payments.length && (
          <span className="text-xs text-muted-foreground">
            Showing {filtered.length} of {payments.length}
          </span>
        )}
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">#</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading payments...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-20 text-muted-foreground">
                  <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No payments found</p>
                  <p className="text-sm mt-1">
                    {search || statusFilter !== 'all' || methodFilter !== 'all'
                      ? 'Try adjusting your filters'
                      : 'No payments yet'}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => {
                const cfg        = getStatus(p.status);
                const StatusIcon = cfg.icon;
                return (
                  <TableRow
                    key={p.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setSelected(p)}
                  >
                    {/* ID */}
                    <TableCell>
                      <span className="text-xs font-black font-mono text-muted-foreground">#{p.id}</span>
                    </TableCell>

                    {/* Customer */}
                    <TableCell>
                      <p className="text-sm font-bold">{p.customer}</p>
                    </TableCell>

                    {/* Order */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm font-mono font-semibold">{p.order_id}</span>
                      </div>
                    </TableCell>

                    {/* Method */}
                    <TableCell>
                      <MethodBadge method={p.payment_method} />
                    </TableCell>

                    {/* Transaction ID */}
                    <TableCell>
                      {p.transaction_id ? (
                        <span className="text-xs font-mono text-muted-foreground truncate max-w-[140px] block">
                          {p.transaction_id}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* Amount */}
                    <TableCell>
                      <span className="text-sm font-black">{fmtMoney(p.amount)}</span>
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
                      <span className="text-sm text-muted-foreground">{fmtDate(p.created_at)}</span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Detail dialog */}
      <PaymentDetailDialog payment={selected} onClose={() => setSelected(null)} />
    </div>
  );
}