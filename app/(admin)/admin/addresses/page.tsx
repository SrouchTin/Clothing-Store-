'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, MapPin, Search, Star, Phone, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Address {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  province: string;
  is_default: boolean;
  created_at: string;
  user?: { id: number; name: string; email: string };
}

// ─── API ──────────────────────────────────────────────────────────────────────
// NOTE: There is no GET /Admin/Addresses route in the API.
// Addresses are loaded per-customer via GET /Admin/Customers/{id}.
// This page shows addresses already embedded in customer data.
// If your backend adds GET /Admin/Addresses later, swap the fetch below.

function getBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/$/, '');
}
function authHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchAllAddresses(): Promise<Address[]> {
  // Load all customers with their addresses embedded
  const res = await fetch(`${getBaseUrl()}/Admin/Customers`, {
    headers: authHeaders(), cache: 'no-store',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const customers: any[] = await res.json();

  // Flatten all addresses from all customers
  const addresses: Address[] = [];
  for (const c of customers) {
    // Fetch each customer's full detail to get addresses
    const detail = await fetch(`${getBaseUrl()}/Admin/Customers/${c.id}`, {
      headers: authHeaders(), cache: 'no-store',
    });
    if (detail.ok) {
      const full = await detail.json();
      (full.addresses ?? []).forEach((addr: Address) => {
        addresses.push({ ...addr, user: { id: c.id, name: c.name, email: c.email } });
      });
    }
  }
  return addresses;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminAddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]       = useState('');

  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      setAddresses(await fetchAllAddresses());
    } catch (err) {
      console.error('Failed to load addresses:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = addresses.filter((a) => {
    const q = search.toLowerCase();
    return (
      !q ||
      a.full_name.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.province.toLowerCase().includes(q) ||
      (a.user?.name ?? '').toLowerCase().includes(q)
    );
  });

  const totalDefault = addresses.filter((a) => a.is_default).length;

  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Addresses</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {addresses.length} total · {totalDefault} default addresses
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
          { label: 'Total Addresses', value: addresses.length,    icon: MapPin },
          { label: 'Default Set',     value: totalDefault,        icon: Star },
          { label: 'Customers',       value: new Set(addresses.map((a) => a.user_id)).size, icon: User },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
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
          placeholder="Search by name, city or customer..."
          className="pl-10"
        />
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Full Name</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Label</TableHead>
              <TableHead>Default</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading addresses...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <MapPin className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No addresses found</p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((addr) => (
                <TableRow key={addr.id} className="hover:bg-muted/50">
                  <TableCell>
                    {addr.user ? (
                      <div>
                        <p className="font-bold text-sm">{addr.user.name}</p>
                        <p className="text-xs text-muted-foreground">{addr.user.email}</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="text-sm font-semibold">{addr.full_name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm">{addr.address_line}</p>
                        <p className="text-xs text-muted-foreground">{addr.city}, {addr.province}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="text-sm">{addr.phone}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px] font-black uppercase">
                      {addr.label || 'Home'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {addr.is_default ? (
                      <Badge variant="default" className="text-[10px] font-black gap-1">
                        <Star className="h-2.5 w-2.5" /> Default
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}