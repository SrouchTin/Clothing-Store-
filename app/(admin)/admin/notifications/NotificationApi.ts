// ─── NTTI Shop — Notification API ────────────────────────────────────────────
import api from '@/app/lib/axios';
import type { Notification, SendNotificationPayload } from './types';

export async function sendNotification(payload: SendNotificationPayload): Promise<void> {
  await api.post('/Admin/Notifications/Send', payload);
}

export async function fetchNotifications(): Promise<{
  notifications: Notification[];
  unread_count: number;
}> {
  try {
    const res  = await api.get('/Notifications');
    const raw  = res.data;

    // Handle every possible shape the API might return
    let arr: Notification[] = [];
    if (Array.isArray(raw))             arr = raw;
    else if (Array.isArray(raw?.data))  arr = raw.data;
    else if (Array.isArray(raw?.notifications)) arr = raw.notifications;
    else {
      console.warn('[NotificationApi] Unknown response shape:', raw);
      arr = [];
    }

    // Sanitize each item — ensure message is always a string
    const notifications = arr.map((n: any) => ({
      ...n,
      message:  String(n.message  ?? ''),
      is_read:  Boolean(n.is_read),
    }));

    const unread_count =
      typeof raw?.unread_count === 'number'
        ? raw.unread_count
        : notifications.filter((n) => !n.is_read).length;

    return { notifications, unread_count };
  } catch (err) {
    console.error('[NotificationApi] fetchNotifications failed:', err);
    return { notifications: [], unread_count: 0 };
  }
}

export async function markNotificationRead(id: number): Promise<void> {
  await api.patch(`/Notifications/${id}/Read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch('/Notifications/Read-All');
}

export async function fetchCustomersForNotification(): Promise<{
  id: number; name: string; email: string;
}[]> {
  try {
    const res = await api.get('/Admin/Customers');
    const raw = res.data;
    const arr = Array.isArray(raw) ? raw : (raw?.data ?? []);
    return arr.map((c: any) => ({
      id:    c.id,
      name:  String(c.name  ?? ''),
      email: String(c.email ?? ''),
    }));
  } catch (err) {
    console.error('[NotificationApi] fetchCustomersForNotification failed:', err);
    return [];
  }
}