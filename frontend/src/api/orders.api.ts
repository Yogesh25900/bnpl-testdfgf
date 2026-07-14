import client from './client';

export type OrderStatus = 'processing' | 'in_transit' | 'delivered' | 'cancelled';

export interface OrderItem {
  id: string;
  order_number: string;
  product_name: string;
  product_id: string | null;
  items_count: number;
  total_amount: number;
  payment_method: string;
  status: OrderStatus;
  delivery_address: string | null;
  delivery_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface GetMyOrdersResponse {
  data: OrderItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface CreateOrderPayload {
  product_name: string;
  product_id?: string;
  items_count: number;
  total_amount: number;
  payment_method?: string;
  delivery_address?: string;
  delivery_date?: string;
}

export interface CreateOrderResponse {
  success: boolean;
  data: OrderItem;
}

export interface CheckoutPurchasePayload {
  product_id: string;
  quantity: number;
  delivery_option?: 'standard' | 'express' | 'overnight';
  emi_term_months?: number;
  delivery_address?: string;
}

export interface CheckoutPurchaseResponse {
  success: boolean;
  data: {
    order: OrderItem;
    wallet: {
      id: string;
      user_id: string;
      balance: number;
      total_topup: number;
      total_spent: number;
      created_at: string;
      updated_at: string;
    };
    repayment: {
      id: string;
      order_id: string;
      total_amount: number;
      principal_amount: number;
      interest_amount: number;
      installment_amount: number;
      amount_paid: number;
      remaining_amount: number;
      down_payment_amount: number;
      installment_count: number;
      next_due_date: string | null;
      status: string;
    };
    installments: Array<{
      id: string;
      repayment_id: string;
      installment_number: number;
      amount: number;
      paid_amount: number;
      principal_amount: number;
      interest_amount: number;
      due_date: string;
      status: string;
      paid_at: string | null;
      transaction_uuid: string | null;
    }>;
    transaction: {
      id: string;
      transaction_uuid: string;
      payment_method: string;
      amount: number;
      status: string;
      created_at: string;
    };
    inventory_item: {
      id: string;
      name: string;
      sku: string;
      quantity: number;
    };
  };
}

export const ordersApi = {
  getMyOrders: (params?: { status?: OrderStatus; limit?: number; offset?: number }) =>
    client.get<any, GetMyOrdersResponse>('/orders/me', {
      params: {
        status: params?.status,
        limit: params?.limit ?? 100,
        offset: params?.offset ?? 0,
      },
    }),

  createOrder: (payload: CreateOrderPayload) =>
    client.post<any, CreateOrderResponse>('/orders', payload),

  // Resolves to AxiosResponse<CheckoutPurchaseResponse>, so callers read
  // `response.data` for the envelope and `response.data.data` for the payload.
  checkoutPurchase: (payload: CheckoutPurchasePayload) =>
    client.post<CheckoutPurchaseResponse>('/orders/checkout', payload),
};
