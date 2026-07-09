'use client';

import React, { useState } from 'react';
import {
  MapPin, Mail, Phone, Package, CreditCard,
  Truck, CheckCircle2, Hash, User, ShoppingBag,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import type { Order, OrderStatus } from './types';
// import { updateOrderStatus, updateOrderTracking } from './OrderApi';
import { getStatusConfig, fmtDate, fmtDateTime, fmtMoney, ALL_STATUSES } from './orderHelpers';
import { updateOrderStatus } from './OrderApi';

// ─── Props ────────────────────────────────────────────────────────────────────

interface OrderDrawerProps {
  order: Order | null;
  onClose: () => void;
  onUpdated: (updated: Order) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function OrderDrawer({ order, onClose, onUpdated }: OrderDrawerProps) {
  const [statusLoading, setStatusLoading]     = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingInput, setTrackingInput]     = useState('');
  const [statusError, setStatusError]         = useState<string | null>(null);
  const [trackingError, setTrackingError]     = useState<string | null>(null);
  const [trackingSaved, setTrackingSaved]     = useState(false);

  // Reset tracking input when order changes
  React.useEffect(() => {
    setTrackingInput(order?.tracking_number ?? '');
    setTrackingSaved(false);
    setStatusError(null);
    setTrackingError(null);
  }, [order]);

  if (!order) return null;

  const cfg = getStatusConfig(order.status);
  const StatusIcon = cfg.icon;

  // ── Status update ──────────────────────────────────────────────────────────
  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === order.status) return;
    try {
      setStatusLoading(true);
      setStatusError(null);
      const updated = await updateOrderStatus(order.id, { status: newStatus as OrderStatus });
      onUpdated(updated);
    } catch (err: any) {
      setStatusError(err.message ?? 'Failed to update status');
    } finally {
      setStatusLoading(false);
    }
  };

// ── Tracking update ────────────────────────────────────────────────────────
  const handleTrackingSave = async () => {
    if (!trackingInput.trim()) return;
    try {
      setTrackingLoading(true);
      setTrackingError(null);

      // ✅ updateOrderTracking returns void — no data comes back
    //   await updateOrderTracking(order.id, { tracking_number: trackingInput.trim() });

      // ✅ Build updated order locally instead of using return value
      onUpdated({ ...order, tracking_number: trackingInput.trim() });

      setTrackingSaved(true);
      setTimeout(() => setTrackingSaved(false), 3000);
    } catch (err: any) {
      setTrackingError(err.message ?? 'Failed to save tracking');
    } finally {
      setTrackingLoading(false);
    }
  };

  const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api').replace('/api', '');

  return (
    <Sheet open={!!order} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="right" className="w-full max-w-lg p-0 flex flex-col gap-0">
        <SheetHeader className="px-6 py-5 border-b shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <SheetTitle className="text-base font-black">
                Order {order.order_number ?? `#${order.id}`}
              </SheetTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Placed {fmtDateTime(order.created_at)}
              </p>
            </div>
            <Badge variant={cfg.variant} className="gap-1.5 font-black">
              <StatusIcon className="h-3 w-3" />
              {cfg.label}
            </Badge>
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="px-6 py-6 space-y-6">

            {/* ── Status Management ─────────────────────────────────── */}
            <div className="space-y-3">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                Update Status
              </p>
              <div className="flex gap-2">
                <Select
                  value={order.status}
                  onValueChange={handleStatusChange}
                  disabled={statusLoading || cfg.next.length === 0}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_STATUSES.map((s) => {
                      const sc = getStatusConfig(s);
                      const isCurrentOrNext = s === order.status || cfg.next.includes(s);
                      return (
                        <SelectItem key={s} value={s} disabled={!isCurrentOrNext}>
                          <div className="flex items-center gap-2">
                            <sc.icon className={`h-3.5 w-3.5 ${sc.color}`} />
                            {sc.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {statusLoading && (
                  <div className="flex items-center px-3 text-xs text-muted-foreground">Saving…</div>
                )}
              </div>
              {cfg.next.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  This order is <strong>{cfg.label}</strong> — no further status changes allowed.
                </p>
              )}
              {statusError && <p className="text-xs text-destructive">{statusError}</p>}
            </div>

            {/* ── Tracking Number ───────────────────────────────────── */}
            <div className="space-y-3">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                Tracking Number
              </p>
              <div className="flex gap-2">
                <Input
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="e.g. TH123456789KH"
                  className="flex-1 font-mono text-sm"
                />
                <Button
                  onClick={handleTrackingSave}
                  disabled={trackingLoading || !trackingInput.trim()}
                  size="sm"
                  variant={trackingSaved ? 'default' : 'outline'}
                  className="shrink-0"
                >
                  {trackingLoading ? 'Saving…' : trackingSaved ? (
                    <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Saved</>
                  ) : 'Save'}
                </Button>
              </div>
              {trackingError && <p className="text-xs text-destructive">{trackingError}</p>}
            </div>

            <Separator />

            {/* ── Customer Info ─────────────────────────────────────── */}
            {order.user && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Customer</p>
                <div className="rounded-xl border bg-muted/30 divide-y overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3">
                    <User className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Name</p>
                      <p className="text-sm font-semibold">{order.user.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Email</p>
                      <p className="text-sm font-semibold">{order.user.email}</p>
                    </div>
                  </div>
                  {order.user.phone && (
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div>
                        <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Phone</p>
                        <p className="text-sm font-semibold">{order.user.phone}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Shipping Address ──────────────────────────────────── */}
            {order.shipping_address && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  Shipping Address
                </p>
                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold">{order.shipping_address.full_name}</p>
                      <p className="text-sm text-muted-foreground">{order.shipping_address.phone}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.shipping_address.address_line}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {order.shipping_address.city}, {order.shipping_address.province}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Order Items ───────────────────────────────────────── */}
            {order.items && order.items.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  Items ({order.items.length})
                </p>
                <div className="space-y-2">
                  {order.items.map((item) => {
                    const imgUrl = item.product?.images?.find((i) => i.is_primary)?.image_url
                      ?? item.product?.images?.[0]?.image_url;
                    const resolvedImg = imgUrl
                      ? (imgUrl.startsWith('http') ? imgUrl : `${API_BASE}/${imgUrl}`)
                      : null;

                    return (
                      <div key={item.id} className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
                        {/* Thumbnail */}
                        <div className="h-12 w-12 rounded-lg overflow-hidden bg-muted border shrink-0">
                          {resolvedImg ? (
                            <img src={resolvedImg} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">
                            {item.product?.name ?? `Product #${item.product_id}`}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {item.variant?.sku && (
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {item.variant.sku}
                              </span>
                            )}
                            {item.variant?.size && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-black">
                                {item.variant.size}
                              </Badge>
                            )}
                            {item.variant?.color && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-black">
                                {item.variant.color}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Price */}
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black">{fmtMoney(item.subtotal)}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {item.quantity} × {fmtMoney(item.unit_price)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Payment ───────────────────────────────────────────── */}
            {order.payment && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Payment</p>
                <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-semibold capitalize">{order.payment.method}</span>
                    <Badge
                      variant={order.payment.status === 'paid' ? 'default' : 'outline'}
                      className="text-[10px] font-black ml-auto"
                    >
                      {order.payment.status}
                    </Badge>
                  </div>
                  {order.payment.paid_at && (
                    <p className="text-xs text-muted-foreground pl-6">
                      Paid on {fmtDate(order.payment.paid_at)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ── Notes ─────────────────────────────────────────────── */}
            {order.notes && (
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  Customer Notes
                </p>
                <div className="rounded-xl border bg-amber-50 border-amber-100 p-4">
                  <p className="text-sm text-amber-800 italic">&ldquo;{order.notes}&rdquo;</p>
                </div>
              </div>
            )}

            <Separator />

            {/* ── Order Summary ─────────────────────────────────────── */}
            <div className="rounded-xl border bg-muted/30 px-4 py-3 space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground font-semibold">Order ID</span>
                <span className="font-black">#{order.id}</span>
              </div>
              {order.order_number && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">Order Number</span>
                  <span className="font-black font-mono">{order.order_number}</span>
                </div>
              )}
              {order.tracking_number && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">Tracking</span>
                  <span className="font-black font-mono">{order.tracking_number}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground font-semibold">Placed</span>
                <span className="font-black">{fmtDateTime(order.created_at)}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-sm font-black">Total</span>
                <span className="text-base font-black">{fmtMoney(order.total_amount)}</span>
              </div>
            </div>

          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}