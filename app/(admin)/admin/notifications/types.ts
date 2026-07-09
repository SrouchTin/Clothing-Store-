// ─── NTTI Shop — Notification Types ──────────────────────────────────────────
// Matches exact API response — no 'title' field, only 'message'

export interface Notification {
  id: number;
  user_id: number;
  message: string;       // ← only field, no title
  is_read: boolean;
  created_at: string;
  updated_at: string;
  user?: { id: number; name: string; email: string };
}

export interface SendNotificationPayload {
  user_id: number;
  title: string;         
  message: string;
}

export interface NotificationsResponse {
  success: boolean;
  unread_count: number;
  data: Notification[];
}