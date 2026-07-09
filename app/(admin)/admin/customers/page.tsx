'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Users, CheckCircle2, XCircle, Mail, ShoppingBag, Calendar, Eye, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Customer } from './types';
import { fetchCustomers, fetchCustomer, deleteCustomer } from './CustomerApi';
import CustomerDrawer from './CustomerDrawer';
import DeleteCustomerDialog from './DeleteCustomerDialog';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function fmtMoney(n: number) { return `$${Number(n).toFixed(2)}`; }
function getInitials(name: string) { return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2); }

const AVATAR_COLORS = ['bg-violet-600','bg-sky-600','bg-emerald-600','bg-rose-600','bg-amber-600','bg-indigo-600'];
function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminCustomersPage() {
  const [customers, setCustomers]           = useState<Customer[]>([]);
  const [loading, setLoading]               = useState(true);
  const [refreshing, setRefreshing]         = useState(false);
  const [search, setSearch]                 = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  const [drawerCustomer, setDrawerCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget]     = useState<Customer | null>(null);
  const [deleteLoading, setDeleteLoading]   = useState(false);

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      setCustomers(await fetchCustomers());
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filters ───────────────────────────────────────────────────────────────
  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.phone ?? '').includes(q);
    const matchVerified = verifiedFilter === 'all' || (verifiedFilter === 'verified' ? !!c.email_verified_at : !c.email_verified_at);
    return matchSearch && matchVerified;
  });

  // ── Open drawer ───────────────────────────────────────────────────────────
  const openDrawer = async (c: Customer) => {
    setDrawerCustomer(c);
    try {
      const full = await fetchCustomer(c.id);
      setDrawerCustomer(full);
    } catch { /* keep basic data */ }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      await deleteCustomer(deleteTarget.id);
      if (drawerCustomer?.id === deleteTarget.id) setDrawerCustomer(null);
      setDeleteTarget(null);
      load(true);
    } catch (err) { console.error(err); }
    finally { setDeleteLoading(false); }
  };

  const totalVerified   = customers.filter((c) => !!c.email_verified_at).length;
  const totalUnverified = customers.length - totalVerified;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {customers.length} total · {totalVerified} verified · {totalUnverified} unverified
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
          { label: 'Total Customers', value: customers.length, icon: Users,        className: '' },
          { label: 'Verified',        value: totalVerified,    icon: CheckCircle2, className: 'text-emerald-600' },
          { label: 'Unverified',      value: totalUnverified,  icon: XCircle,      className: 'text-amber-600' },
        ].map(({ label, value, icon: Icon, className }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <Icon className={`h-4 w-4 ${className}`} />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="pl-10"
          />
        </div>
        <Select value={verifiedFilter} onValueChange={(v) => setVerifiedFilter(v as any)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Customers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Customers</SelectItem>
            <SelectItem value="verified">Verified Only</SelectItem>
            <SelectItem value="unverified">Unverified Only</SelectItem>
          </SelectContent>
        </Select>
        {filtered.length !== customers.length && (
          <span className="text-xs text-muted-foreground">
            Showing {filtered.length} of {customers.length}
          </span>
        )}
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12"></TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading customers...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No customers found</p>
                  <p className="text-sm mt-1">
                    {search || verifiedFilter !== 'all' ? 'Try adjusting your filters' : 'No customers yet'}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => {
                const totalOrders = c.orders_count ?? c.orders?.length ?? 0;
                const totalSpent  = c.total_spent ?? c.orders?.reduce((s, o) => s + Number(o.total_amount), 0) ?? 0;
                return (
                  <TableRow
                    key={c.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => openDrawer(c)}
                  >
                    {/* Avatar */}
                    <TableCell>
                      <Avatar className="h-9 w-9 rounded-xl">
                        <AvatarFallback className={`rounded-xl text-white text-xs font-black ${avatarColor(c.name)}`}>
                          {getInitials(c.name)}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>

                    {/* Name */}
                    <TableCell>
                      <p className="font-bold text-sm">{c.name}</p>
                      {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                    </TableCell>

                    {/* Email + verified */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-sm text-muted-foreground truncate max-w-[180px]">{c.email}</span>
                        {c.email_verified_at ? (
                          <Badge variant="default" className="text-[10px] font-black gap-1 shrink-0">
                            <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] font-black shrink-0">
                            Unverified
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Orders */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-bold text-sm">{totalOrders}</span>
                      </div>
                      {totalSpent > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">{fmtMoney(totalSpent)}</p>
                      )}
                    </TableCell>

                    {/* Joined */}
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        {fmtDate(c.created_at)}
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDrawer(c)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteTarget(c)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Drawer + Delete dialog */}
      <CustomerDrawer customer={drawerCustomer} onClose={() => setDrawerCustomer(null)} />
      <DeleteCustomerDialog
        customer={deleteTarget}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteLoading}
      />
    </div>
  );
}