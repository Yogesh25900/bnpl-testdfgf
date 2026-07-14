import client from './client';
import { OrderStatus } from './orders.api';

export interface AdminOrder {
  id: string;
  order_number: string;
  product_name: string;
  product_id: string | null;
  // Joined from inventory so the table can show the real product image, with
  // category/vendor/sku as the input to the placeholder fallback.
  product_image_url: string | null;
  product_category: string | null;
  product_vendor: string | null;
  product_sku: string | null;
  user_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_photo_url: string | null;
  total_amount: number;
  status: OrderStatus;
  items_count: number;
  payment_method: string;
  delivery_address: string | null;
  created_at: string;
}

export interface AdminUser {
  id: string;
  phone: string;
  full_name: string | null;
  email: string | null;
  role: string;
  kyc_status: string;
  trust_score: number;
  is_active: boolean;
  profile_photo_url: string | null;
  created_at: string;
}

interface Paged<T> {
  items: T[];
  total: number;
}

// Admin list endpoints answer with { data, total, limit, offset }.
const toPaged = <T>(payload: any): Paged<T> => {
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  const items = payload?.data ?? payload?.items ?? [];
  return { items, total: payload?.total ?? items.length };
};

export const adminApi = {
  listOrders: async (opts?: {
    status?: OrderStatus;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const params: any = {};
    if (opts?.status) params.status = opts.status;
    if (opts?.search) params.search = opts.search;
    if (opts?.limit) params.limit = opts.limit;
    if (opts?.offset) params.offset = opts.offset;

    const res = await client.get('/admin/orders', { params });
    return toPaged<AdminOrder>(res.data);
  },

  updateOrderStatus: async (orderId: string, status: OrderStatus) => {
    const res = await client.post(`/admin/orders/${orderId}/status`, { status });
    return res.data;
  },

  listUsers: async (opts?: { search?: string; limit?: number; offset?: number }) => {
    const params: any = {};
    if (opts?.search) params.search = opts.search;
    if (opts?.limit) params.limit = opts.limit;
    if (opts?.offset) params.offset = opts.offset;

    const res = await client.get('/admin/users', { params });
    return toPaged<AdminUser>(res.data);
  },

  updateUser: async (userId: string, payload: { role?: string; is_active?: boolean }) => {
    const res = await client.put(`/admin/users/${userId}`, payload);
    return res.data;
  },

  createUser: async (payload: {
    phone: string;
    full_name: string;
    email?: string;
    role?: string;
    send_otp?: boolean;
  }) => {
    const res = await client.post('/admin/users', payload);
    return res.data as { data: AdminUser; otp_sent: boolean };
  },

  sendUserOtp: async (userId: string) => {
    const res = await client.post(`/admin/users/${userId}/send-otp`);
    return res.data as { data: { phone: string }; otp_sent: boolean };
  },
};
