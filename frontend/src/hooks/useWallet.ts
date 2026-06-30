import { useState, useCallback } from 'react';
import {
  walletApi,
  WalletBalance,
  TransactionHistoryResponse,
  WithdrawalHistoryResponse,
  WithdrawalRequestPayload,
  TransactionScope,
} from '../api/wallet.api';
import { useAuthStore } from '@/store/auth.store';

export const useWallet = () => {
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [transactions, setTransactions] = useState<TransactionHistoryResponse | null>(null);
  const [withdrawals, setWithdrawals] = useState<WithdrawalHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<any | null>(null);

  const fetchBalance = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setErrorDetails(null);
      const data = await walletApi.getBalance();
      setBalance(data);
      useAuthStore.getState().setWalletBalance(data.balance);
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to fetch wallet balance';
      setError(message);
      setErrorDetails(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTransactionHistory = useCallback(async (
    limit?: number,
    offset?: number,
    scope: TransactionScope = 'all',
  ) => {
    try {
      setLoading(true);
      setError(null);
      setErrorDetails(null);
      const data = await walletApi.getTransactionHistory(limit, offset, scope);
      setTransactions((current) => {
        if (offset && offset > 0 && current) {
          return {
            ...data,
            data: [...current.data, ...data.data],
          };
        }

        return data;
      });
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to fetch transaction history';
      setError(message);
      setErrorDetails(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWithdrawalHistory = useCallback(async (limit?: number, offset?: number) => {
    try {
      setLoading(true);
      setError(null);
      setErrorDetails(null);
      const data = await walletApi.getWithdrawalHistory(limit, offset);
      setWithdrawals((current) => {
        if (offset && offset > 0 && current) {
          return {
            ...data,
            data: [...current.data, ...data.data],
          };
        }

        return data;
      });
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to fetch withdrawal history';
      setError(message);
      setErrorDetails(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const initiateTopup = useCallback(async (amount: number) => {
    try {
      setLoading(true);
      setError(null);
      const response = await walletApi.initiateTopup(amount);
      return response;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to initiate top-up';
      setError(message);
      setErrorDetails(err);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyPayment = useCallback(async (transactionUuid: string, refId: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await walletApi.verifyPayment(transactionUuid, refId);
      setBalance(response.wallet);
      useAuthStore.getState().setWalletBalance(response.wallet.balance);
      return response;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to verify payment';
      setError(message);
      setErrorDetails(err);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const requestWithdrawal = useCallback(async (payload: WithdrawalRequestPayload) => {
    try {
      setLoading(true);
      setError(null);
      const response = await walletApi.requestWithdrawal(payload);
      setBalance(response.wallet);
      useAuthStore.getState().setWalletBalance(response.wallet.balance);
      return response;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to request withdrawal';
      setError(message);
      setErrorDetails(err);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    balance,
    transactions,
    withdrawals,
    loading,
    error,
    errorDetails,
    fetchBalance,
    fetchTransactionHistory,
    fetchWithdrawalHistory,
    initiateTopup,
    verifyPayment,
    requestWithdrawal,
  };
};
