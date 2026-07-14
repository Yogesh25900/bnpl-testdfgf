import client from './client';

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface FaqListQuery {
  search?: string;
  category?: string;
  is_published?: boolean;
  limit?: number;
  offset?: number;
}

export interface CreateFaqPayload {
  question: string;
  answer: string;
  category?: string | null;
  is_published?: boolean;
  sort_order?: number;
}

export type UpdateFaqPayload = Partial<CreateFaqPayload>;

// The backend is inconsistent about enveloping: some handlers return the raw
// value, others wrap it in { data }. Unwrap both shapes.
const unwrap = <T>(response: any): T => response.data?.data ?? response.data;

// List endpoints answer with a { data, total, limit, offset } envelope. Read it
// directly rather than via unwrap(), which would collapse it and lose `total`.
const toList = (payload: any): { items: Faq[]; total: number } => {
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  const items = payload?.data ?? payload?.items ?? [];
  return { items, total: payload?.total ?? items.length };
};

const buildParams = (query?: FaqListQuery) => {
  const params: Record<string, any> = {};
  if (query?.search) params.search = query.search;
  if (query?.category) params.category = query.category;
  if (query?.is_published !== undefined) params.is_published = query.is_published;
  if (query?.limit) params.limit = query.limit;
  if (query?.offset) params.offset = query.offset;
  return params;
};

export const faqApi = {
  // Public: only published FAQs.
  list: async (query?: FaqListQuery) => {
    const response = await client.get('/faqs', { params: buildParams(query) });
    return toList(response.data);
  },

  getById: async (id: string) => {
    const response = await client.get(`/faqs/${id}`);
    return unwrap<Faq>(response);
  },

  // Admin: includes unpublished FAQs.
  listAdmin: async (query?: FaqListQuery) => {
    const response = await client.get('/admin/faqs', { params: buildParams(query) });
    return toList(response.data);
  },

  create: async (payload: CreateFaqPayload) => {
    const response = await client.post('/admin/faqs', payload);
    return unwrap<Faq>(response);
  },

  update: async (id: string, payload: UpdateFaqPayload) => {
    const response = await client.patch(`/admin/faqs/${id}`, payload);
    return unwrap<Faq>(response);
  },

  remove: async (id: string) => {
    const response = await client.delete(`/admin/faqs/${id}`);
    return unwrap<{ success: boolean }>(response);
  },
};
