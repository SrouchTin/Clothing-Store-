'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, Send, RefreshCw, CheckCheck,
  Check, Loader2, CheckCircle2, AlertCircle, Search,
} from 'lucide-react';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Badge }     from '@/components/ui/badge';
import { Textarea }  from '@/components/ui/textarea';
import { Label }     from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import type { Notification } from './types';
import {
  sendNotification, fetchNotifications,
  markNotificationRead, markAllNotificationsRead,
  fetchCustomersForNotification,
} from './NotificationApi';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function getInitials(name: string | null | undefined) {
  if (!name) return "??";
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Customer { id: number; name: string; email: string }

// ─── Send Form ────────────────────────────────────────────────────────────────

function SendNotificationForm({ onSent }: { onSent: () => void }) {
  const [customers, setCustomers]     = useState<Customer[]>([]);
  const [userId, setUserId]           = useState('');
  const [title, setTitle]             = useState('');
  const [message, setMessage]         = useState('');
  const [loading, setLoading]         = useState(false);
  const [catsLoading, setCatsLoading] = useState(true);
  const [success, setSuccess]         = useState(false);
  const [error, setError]             = useState<string | null>(null);

  useEffect(() => {
    fetchCustomersForNotification()
      .then(setCustomers)
      .catch((e) => setError('Could not load customers: ' + e.message))
      .finally(() => setCatsLoading(false));
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId)         return setError('Please select a recipient.');
    if (!title.trim())   return setError('Title is required.');
    if (!message.trim()) return setError('Message is required.');
    try {
      setLoading(true);
      await sendNotification({ user_id: Number(userId), title: title.trim(), message: message.trim() });
      setSuccess(true);
      setUserId(''); setTitle(''); setMessage('');
      onSent();
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.response?.data?.message ?? err.message ?? 'Failed to send.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-black">
          <Send className="h-4 w-4" /> Send Notification
        </CardTitle>
        <CardDescription>Send a message directly to any customer</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSend} className="space-y-4">

          {success && (
            <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> Notification sent successfully!
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          {/* Recipient */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Send To *</Label>
            <Select value={userId} onValueChange={setUserId} disabled={catsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={catsLoading ? 'Loading...' : 'Select customer...'} />
              </SelectTrigger>
              <SelectContent>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-5 w-5 rounded-md shrink-0">
                        <AvatarFallback className="rounded-md bg-slate-900 text-white text-[8px] font-black">
                          {getInitials(c.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-muted-foreground text-xs">{c.email}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Your order has been shipped!"
              maxLength={100}
            />
            <p className="text-[10px] text-muted-foreground text-right">{title.length}/100</p>
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Message *</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message here..."
              rows={4}
              maxLength={500}
              className="resize-none"
            />
            <p className="text-[10px] text-muted-foreground text-right">{message.length}/500</p>
          </div>

          <Button
            type="submit"
            disabled={loading || !userId || !title.trim() || !message.trim()}
            className="w-full"
          >
            {loading
              ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</>
              : <><Send className="h-4 w-4 mr-2" /> Send Notification</>
            }
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ─── Notification History ─────────────────────────────────────────────────────

function NotificationHistory({ refreshKey }: { refreshKey: number }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [markingAll, setMarkingAll]       = useState(false);
  const [search, setSearch]               = useState('');

  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      const { notifications: data, unread_count } = await fetchNotifications();
      setNotifications(Array.isArray(data) ? data : []);
      setUnreadCount(unread_count);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload when parent sends a new notification
  useEffect(() => { load(); }, [load, refreshKey]);

  const handleMarkRead = async (id: number) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) { console.error(err); }
  };

  const handleMarkAll = async () => {
    try {
      setMarkingAll(true);
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) { console.error(err); }
    finally { setMarkingAll(false); }
  };

  // Safe search — coerce everything to string before toLowerCase
  const filtered = notifications.filter((n) => {
    if (!search) return true;
    const q = String(search).toLowerCase();
    const msg = String(n.message ?? "").toLowerCase();
    return msg.includes(q);
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-black">
              <Bell className="h-4 w-4" />
              Notification History
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-[10px] font-black h-5 px-1.5">
                  {unreadCount} unread
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="mt-1">
              {notifications.length} total · {unreadCount} unread
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={handleMarkAll} disabled={markingAll}>
                {markingAll
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  : <CheckCheck className="h-3.5 w-3.5 mr-1.5" />
                }
                Mark all read
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notifications..."
            suppressHydrationWarning
            className="pl-10"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Bell className="h-10 w-10 mb-3 opacity-30" />
            <p className="font-semibold">No notifications</p>
            <p className="text-sm mt-1">
              {search ? 'Try adjusting your search' : 'Send a notification to get started'}
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`flex items-start gap-4 px-6 py-4 transition-colors ${
                  n.is_read ? 'bg-background hover:bg-muted/30' : 'bg-blue-50/50 hover:bg-blue-50'
                }`}
              >
                {/* Unread dot */}
                <div className="mt-2 shrink-0">
                  <div className={`h-2 w-2 rounded-full ${n.is_read ? 'bg-muted-foreground/20' : 'bg-blue-500'}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {!n.is_read && (
                        <Badge variant="secondary" className="text-[10px] font-black">New</Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {fmtDate(n.created_at)}
                      </span>
                    </div>
                  </div>
                  <p className={`text-sm mt-1 leading-relaxed ${n.is_read ? 'text-muted-foreground' : 'font-semibold text-foreground'}`}>
                    {n.message}
                  </p>
                </div>

                {/* Mark read */}
                {!n.is_read && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 mt-0.5"
                    onClick={() => handleMarkRead(n.id)}
                    title="Mark as read"
                  >
                    <Check className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminNotificationsPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>
      <div>
        <h1 className="text-2xl font-black tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Send messages to customers and view notification history
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <SendNotificationForm onSent={() => setRefreshKey((k) => k + 1)} />
        </div>
        <div className="lg:col-span-2">
          <NotificationHistory refreshKey={refreshKey} />
        </div>
      </div>
    </div>
  );
}