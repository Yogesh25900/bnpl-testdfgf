import client from './client';

/** Mirrors the backend's TransactionScope. */
export type TransactionScope = 'all' | 'wallet';

export interface WalletBalance {
  id: string;
  user_id: string;
  balance: number;
  total_topup: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentTransaction {
  id: string;
  transaction_uuid: string;
  payment_method: string;
  amount: number;
  status: string;
  esewa_transaction_id?: string;
  created_at: string;
  updated_at: string;
}

export interface WithdrawalItem {
  id: string;
  user_id: string;
  wallet_id: string;
  withdrawal_uuid: string;
  transaction_uuid: string | null;
  amount: number;
  fee_amount: number;
  net_amount: number;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  bank_account_type: string;
  status: string;
  failure_reason: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopupInitiateResponse {
  payment_url: string;
  transaction_uuid: string;
  amount: number;
  form_data: {
    amount: string;
    tax_amount: string;
    total_amount: string;
    transaction_uuid: string;
    product_code: string;
    product_service_charge: string;
    product_delivery_charge: string;
    success_url: string;
    failure_url: string;
    signed_field_names: string;
    signature: string;
  };
}

export interface TransactionHistoryResponse {
  data: PaymentTransaction[];
  total: number;
  limit: number;
  offset: number;
}

export interface WithdrawalHistoryResponse {
  data: WithdrawalItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface WithdrawalRequestPayload {
  amount: number;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  bank_account_type: string;
}

const unwrapResponse = <T>(response: any): T => {
  return response.data?.data ?? response.data;
};

/**
 * Paginated endpoints answer with { data, total, limit, offset }. unwrapResponse
 * would peel that down to the bare array, and the caller reading `.data` off an
 * array silently gets undefined — which renders as an empty list forever. Keep
 * the envelope intact instead.
 */
const unwrapPaged = <T>(response: any, limit: number, offset: number) => {
  const payload = response.data;
  const items: T[] = Array.isArray(payload) ? payload : payload?.data ?? [];

  return {
    data: items,
    total: payload?.total ?? items.length,
    limit: payload?.limit ?? limit,
    offset: payload?.offset ?? offset,
  };
};

export const walletApi = {
  // Get wallet balance
  getBalance: async () => {
    const response = await client.get('/wallet/balance');
    return unwrapResponse<WalletBalance>(response);
  },

  // Initiate eSewa top-up payment
  initiateTopup: async (amount: number) => {
    const response = await client.post('/wallet/topup/initiate', { amount });
    return unwrapResponse<TopupInitiateResponse>(response);
  },

  // Verify eSewa payment and update wallet
  verifyPayment: async (transactionUuid: string, refId: string) => {
    const response = await client.get('/wallet/topup/verify', {
      params: {
        transaction_uuid: transactionUuid,
        refId,
      },
    });

    return unwrapResponse<{ success: boolean; wallet: WalletBalance }>(response);
  },

  /**
   * @param scope 'wallet' returns only top-ups and withdrawals — money moving
   *              in or out of the wallet itself. 'all' (the default) also
   *              includes BNPL purchases and installment repayments.
   */
  getTransactionHistory: async (limit?: number, offset?: number, scope: TransactionScope = 'all') => {
    const resolvedLimit = limit || 20;
    const resolvedOffset = offset || 0;

    const response = await client.get('/wallet/transactions', {
      params: { limit: resolvedLimit, offset: resolvedOffset, scope },
    });

    return unwrapPaged<PaymentTransaction>(
      response,
      resolvedLimit,
      resolvedOffset,
    ) as TransactionHistoryResponse;
  },

  // Request wallet withdrawal
  requestWithdrawal: async (payload: WithdrawalRequestPayload) => {
    const response = await client.post('/wallet/withdrawals', payload);
    return unwrapResponse<{
      withdrawal: WithdrawalItem;
      transaction: PaymentTransaction;
      wallet: WalletBalance;
    }>(response);
  },

  // Get withdrawal history
  getWithdrawalHistory: async (limit?: number, offset?: number) => {
    const resolvedLimit = limit || 20;
    const resolvedOffset = offset || 0;

    const response = await client.get('/wallet/withdrawals', {
      params: { limit: resolvedLimit, offset: resolvedOffset },
    });

    return unwrapPaged<WithdrawalItem>(
      response,
      resolvedLimit,
      resolvedOffset,
    ) as WithdrawalHistoryResponse;
  },
};
