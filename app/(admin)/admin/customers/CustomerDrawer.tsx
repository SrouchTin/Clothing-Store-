'use client';

import React from 'react';
import {
  Mail, Phone, MapPin, ShoppingBag,
  Calendar, CheckCircle2, Clock, XCircle, Package, Star,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Customer } from './types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function fmtMoney(n: number) { return `$${Number(n).toFixed(2)}`; }
function getInitials(name: string) { return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2); }

// ─── Order status config ──────────────────────────────────────────────────────

const ORDER_STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  pending:    { label: 'Pending',    variant: 'outline',     icon: Clock },
  processing: { label: 'Processing', variant: 'secondary',   icon: Package },
  completed:  { label: 'Completed',  variant: 'default',     icon: CheckCircle2 },
  cancelled:  { label: 'Cancelled',  variant: 'destructive', icon: XCircle },
  shipped:    { label: 'Shipped',    variant: 'secondary',   icon: Package },
  paid:       { label: 'Paid',       variant: 'default',     icon: CheckCircle2 },
  refunded:   { label: 'Refunded',   variant: 'outline',     icon: XCircle },
};
const FALLBACK_STATUS = { label: 'Unknown', variant: 'outline' as const, icon: Package };
function getOrderStatus(status: string) { return ORDER_STATUS_MAP[status?.toLowerCase()] ?? FALLBACK_STATUS; }

// ─── Component ────────────────────────────────────────────────────────────────

interface Props { customer: Customer | null; onClose: () => void; }

export default function CustomerDrawer({ customer, onClose }: Props) {
  const totalOrders = customer?.orders?.length ?? customer?.orders_count ?? 0;
  const totalSpent  = customer?.total_spent ?? customer?.orders?.reduce((s, o) => s + Number(o.total_amount), 0) ?? 0;

  return (
    <Sheet open={!!customer} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="right" className="w-full max-w-md p-0 flex flex-col gap-0">
        {customer && (
          <>
            <SheetHeader className="px-6 py-5 border-b shrink-0">
              <SheetTitle className="text-base font-black">Customer Profile</SheetTitle>
            </SheetHeader>

            <ScrollArea className="flex-1">
              <div className="px-6 py-6 space-y-6">

                {/* Identity */}
                <div className="flex items-center gap-4">
                  <Avatar className="h-14 w-14 rounded-2xl shrink-0">
                    <AvatarFallback className="rounded-2xl bg-slate-900 text-white text-lg font-black">
                      {getInitials(customer.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-base font-black truncate">{customer.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{customer.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant="secondary" className="uppercase text-[10px] font-black tracking-wider">
                        {customer.role}
                      </Badge>
                      {customer.email_verified_at ? (
                        <Badge variant="default" className="gap-1 text-[10px] font-black">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] font-black">
                          Unverified
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Orders',      value: totalOrders,          icon: ShoppingBag },
                    { label: 'Total Spent', value: fmtMoney(totalSpent), icon: Star },
                    { label: 'Joined',      value: fmtDate(customer.created_at), icon: Calendar },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="rounded-xl bg-muted/50 border p-3 text-center">
                      <Icon className="h-4 w-4 text-muted-foreground mx-auto mb-1.5" />
                      <p className="text-sm font-black leading-none">{value}</p>
                      <p className="text-[10px] text-muted-foreground mt-1 font-semibold">{label}</p>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Contact */}
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Contact</p>
                  <div className="rounded-xl border divide-y overflow-hidden">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Email</p>
                        <p className="text-sm font-semibold">{customer.email}</p>
                      </div>
                    </div>
                    {customer.phone && (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Phone</p>
                          <p className="text-sm font-semibold">{customer.phone}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Addresses */}
                {!!customer.addresses?.length && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                      Saved Addresses ({customer.addresses.length})
                    </p>
                    <div className="space-y-2">
                      {customer.addresses.map((addr) => (
                        <div key={addr.id} className="rounded-xl border bg-muted/30 p-3">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-bold">{addr.full_name}</p>
                            {addr.is_default && (
                              <Badge variant="default" className="text-[9px] font-black px-1.5 py-0">Default</Badge>
                            )}
                          </div>
                          <div className="flex items-start gap-1.5">
                            <MapPin className="h-3 w-3 text-muted-foreground mt-0.5 shrink-0" />
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {addr.address_line}, {addr.city}, {addr.province}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{addr.phone}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Orders */}
                {!!customer.orders?.length && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Recent Orders</p>
                    <div className="space-y-2">
                      {customer.orders.slice(0, 5).map((order) => {
                        const cfg  = getOrderStatus(order.status);
                        const Icon = cfg.icon;
                        return (
                          <div key={order.id} className="flex items-center justify-between rounded-xl border bg-muted/30 px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-background border">
                                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                              </div>
                              <div>
                                <p className="text-xs font-bold">{order.order_number ?? `#${order.id}`}</p>
                                <p className="text-[10px] text-muted-foreground">{fmtDate(order.created_at)}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={cfg.variant} className="text-[10px] font-black">{cfg.label}</Badge>
                              <span className="text-sm font-black">{fmtMoney(order.total_amount)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Meta */}
                <div className="rounded-xl border bg-muted/30 px-4 py-3 space-y-2.5">
                  {[
                    { label: 'Customer ID',  value: `#${customer.id}` },
                    { label: 'Registered',   value: fmtDate(customer.created_at) },
                    { label: 'Last updated', value: fmtDate(customer.updated_at) },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between text-xs">
                      <span className="text-muted-foreground font-semibold">{label}</span>
                      <span className="font-black">{value}</span>
                    </div>
                  ))}
                </div>

              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}