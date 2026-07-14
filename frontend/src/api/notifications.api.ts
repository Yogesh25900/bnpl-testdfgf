import client from './client';

export type NotificationType =
  | 'order'
  | 'kyc'
  | 'user'
  | 'feedback'
  | 'payment'
  | 'repayment'
  | 'wallet'
  | string;

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  data: Record<string, any> | null;
  created_at: string;
}

const unwrap = <T>(response: any): T => response.data?.data ?? response.data;

// GET /notifications answers with { data, total, unread_count, limit, offset }.
const toList = (payload: any): { items: AppNotification[]; total: number } => {
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  const items = payload?.data ?? payload?.items ?? [];
  return { items, total: payload?.total ?? items.length };
};

export const notificationsApi = {
  list: async (opts?: { limit?: number; offset?: number }) => {
    const params: Record<string, any> = {};
    if (opts?.limit) params.limit = opts.limit;
    if (opts?.offset) params.offset = opts.offset;

    const response = await client.get('/notifications', { params });
    return toList(response.data);
  },

  unreadCount: async () => {
    const response = await client.get('/notifications/unread-count');
    const payload = unwrap<{ count: number }>(response);
    return payload?.count ?? 0;
  },

  markRead: async (id: string) => {
    const response = await client.patch(`/notifications/${id}/read`);
    return unwrap<{ success: boolean }>(response);
  },

  markAllRead: async () => {
    const response = await client.patch('/notifications/read-all');
    return unwrap<{ success: boolean }>(response);
  },

  remove: async (id: string) => {
    const response = await client.delete(`/notifications/${id}`);
    return unwrap<{ success: boolean }>(response);
  },

  removeAll: async () => {
    const response = await client.delete('/notifications/all');
    return unwrap<{ success: boolean }>(response);
  },
};
