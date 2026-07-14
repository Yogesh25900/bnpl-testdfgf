import client from './client';

export type FeedbackCategory = 'general' | 'payment' | 'order' | 'kyc' | 'technical' | 'other';
export type FeedbackStatus = 'new' | 'in_review' | 'resolved' | 'closed';

export interface Feedback {
  id: string;
  user_id: string | null;
  name: string | null;
  email: string | null;
  subject: string;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
  admin_reply: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackListQuery {
  search?: string;
  status?: FeedbackStatus;
  category?: FeedbackCategory;
  limit?: number;
  offset?: number;
}

export interface SubmitFeedbackPayload {
  subject: string;
  category: FeedbackCategory;
  message: string;
  name?: string;
  email?: string;
}

export interface UpdateFeedbackPayload {
  status?: FeedbackStatus;
  admin_reply?: string;
}

export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'general',
  'payment',
  'order',
  'kyc',
  'technical',
  'other',
];

export const FEEDBACK_STATUSES: FeedbackStatus[] = ['new', 'in_review', 'resolved', 'closed'];

const unwrap = <T>(response: any): T => response.data?.data ?? response.data;

// List endpoints answer with a { data, total, limit, offset } envelope.
const toList = (payload: any): { items: Feedback[]; total: number } => {
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  const items = payload?.data ?? payload?.items ?? [];
  return { items, total: payload?.total ?? items.length };
};

export const feedbackApi = {
  // Customer-facing submission (Support page).
  submit: async (payload: SubmitFeedbackPayload) => {
    const response = await client.post('/feedback', payload);
    return unwrap<Feedback>(response);
  },

  listAdmin: async (query?: FeedbackListQuery) => {
    const params: Record<string, any> = {};
    if (query?.search) params.search = query.search;
    if (query?.status) params.status = query.status;
    if (query?.category) params.category = query.category;
    if (query?.limit) params.limit = query.limit;
    if (query?.offset) params.offset = query.offset;

    const response = await client.get('/admin/feedback', { params });
    return toList(response.data);
  },

  getById: async (id: string) => {
    const response = await client.get(`/admin/feedback/${id}`);
    return unwrap<Feedback>(response);
  },

  update: async (id: string, payload: UpdateFeedbackPayload) => {
    const response = await client.patch(`/admin/feedback/${id}`, payload);
    return unwrap<Feedback>(response);
  },

  remove: async (id: string) => {
    const response = await client.delete(`/admin/feedback/${id}`);
    return unwrap<{ success: boolean }>(response);
  },
};
