import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, Search, ArrowUp, ArrowDown, Wallet, RefreshCw, AlertCircle } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { walletApi } from '@/api/wallet.api';
import { ordersApi } from '@/api/orders.api';
import { repaymentsApi } from '@/api/repayments.api';

export const TransactionHistoryPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const { balance, loading: walletLoading, fetchBalance, fetchTransactionHistory } = useWallet();
  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<any | null>(null);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        // If not authenticated, prompt login instead of calling protected endpoints
        if (!isAuthenticated) {
          setError('Please login to view your transactions');
          setLoading(false);
          return;
        }

        await fetchBalance();

        const [walletResp, ordersResp, repaymentsResp] = await Promise.all([
          walletApi.getTransactionHistory(100, 0),
          ordersApi.getMyOrders({ limit: 100, offset: 0 }),
          repaymentsApi.getMyRepayments(),
        ]);

        const normalizeList = (resp: any) => {
          if (!resp) return [];
          if (Array.isArray(resp)) return resp;
          if (Array.isArray(resp.data)) return resp.data;
          if (Array.isArray(resp.data?.data)) return resp.data.data;
          return [];
        };

        const walletTxns = (normalizeList(walletResp) ?? []).map((t: any) => ({
          id: t.id,
          transaction_uuid: t.transaction_uuid,
          payment_method: t.payment_method,
          amount: t.amount,
          status: t.status,
          created_at: t.created_at,
        }));

        const orderTxns = (normalizeList(ordersResp) ?? []).map((o: any) => ({
          id: `order-${o.id}`,
          transaction_uuid: o.order_number || o.id,
          payment_method: o.payment_method || 'purchase',
          amount: -(o.total_amount || 0),
          status: 'success',
          created_at: o.created_at,
        }));

        // Convert repayment installments into transaction-like items (debits)
        const repaymentTxns = (normalizeList(repaymentsResp) ?? []).flatMap((r: any) => {
            const installments = r.installments ?? [];
            return (installments || []).map((it: any) => ({
              id: `installment-${it.id}`,
              transaction_uuid: it.id,
              payment_method: 'installment',
              amount: -(it.amount || 0),
              status: it.status || (it.paidDate ? 'success' : 'pending'),
              created_at: it.paidDate || it.dueDate || r.dueDate || r.created_at,
            }));
          });

        // Keep only wallet top-ups (amount>0 or esewa), orders, and installments
        const filteredWalletTxns = walletTxns.filter((t: any) => t.amount > 0 || (t.payment_method && t.payment_method.toLowerCase() === 'esewa'));
        const merged = [...filteredWalletTxns, ...orderTxns, ...repaymentTxns].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setAllTransactions(merged);
      } catch (err: any) {
        setErrorDetails(err);
        const status = err?.response?.status ?? err?.apiCode ?? null;
        if (status === 401 || status === 403) {
          // Force logout and navigate to login
          setError('Authentication required. Redirecting to login...');
          setTimeout(() => navigate('/login'), 800);
        } else {
          setError(err?.response?.data?.message || err?.apiMessage || err?.message || 'Failed to load transactions');
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [fetchBalance, isAuthenticated, navigate]);

  const filteredTransactions = allTransactions.filter((txn) => {
    const matchesSearch =
      txn.transaction_uuid.toLowerCase().includes(searchTerm.toLowerCase()) ||
      txn.payment_method.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMethod = filterMethod === 'all' || txn.payment_method === filterMethod;
    const matchesStatus = filterStatus === 'all' || txn.status === filterStatus;
    return matchesSearch && matchesMethod && matchesStatus;
  });

  const getTxnIcon = (amount: number) => {
    if (amount < 0) {
      return <ArrowUp className="w-5 h-5 text-red-600" />;
    }

    return <ArrowDown className="w-5 h-5 text-green-600" />;
  };

  const getTxnTypeBadge = (amount: number) => {
    const styles = 'px-2.5 py-1 rounded-full text-xs font-medium';
    return amount < 0
      ? `${styles} bg-red-100 text-red-800`
      : `${styles} bg-green-100 text-green-800`;
  };

  const getStatusBadge = (status: string) => {
    const styles = 'px-2.5 py-1 rounded-full text-xs font-medium';
    switch (status) {
      case 'success':
        return `${styles} bg-green-50 text-green-700`;
      case 'pending':
        return `${styles} bg-yellow-50 text-yellow-700`;
      case 'failed':
        return `${styles} bg-red-50 text-red-700`;
      default:
        return `${styles} bg-gray-50 text-gray-700`;
    }
  };

  const totalIncome = allTransactions.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = Math.abs(allTransactions.filter((t) => t.amount < 0).reduce((sum, t) => sum + t.amount, 0));

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Transaction History</h1>
          </div>
          <p className="text-gray-600">View wallet top-ups, purchase deductions, and withdrawal records pulled from the backend.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 font-medium text-sm mb-2">Total Income</p>
            <p className="text-3xl font-bold text-green-600">Rs. {totalIncome.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-2">From top-ups</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 font-medium text-sm mb-2">Total Expense</p>
            <p className="text-3xl font-bold text-red-600">Rs. {totalExpense.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-2">Purchase and installment deductions</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 font-medium text-sm mb-2">Net Balance</p>
            <p className="text-3xl font-bold text-blue-600">Rs. {(balance?.balance ?? totalIncome - totalExpense).toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-2">Current wallet balance</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-4 py-2">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by transaction id or method..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent flex-1 outline-none text-sm text-gray-900 placeholder-gray-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Methods</option>
                  <option value="esewa">eSewa</option>
                  <option value="purchase">Purchase</option>
                  <option value="installment">Installment</option>
                  <option value="withdrawal">Withdrawal</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="success">Success</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div>
                <button
                  onClick={() => {
                    fetchBalance();
                    fetchTransactionHistory(100, 0);
                  }}
                  disabled={loading}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <p className="text-red-700 font-semibold">Unable to load transactions</p>
              <p className="text-gray-600 text-sm mt-2">{error}</p>
            </div>
            {errorDetails && (
              <div className="mt-4 rounded-md bg-gray-50 border border-gray-100 p-3 text-left text-xs text-gray-700">
                <div className="font-semibold mb-2">Error details</div>
                <pre className="whitespace-pre-wrap break-words text-xs">
                  {(() => {
                    try {
                      return JSON.stringify(errorDetails, Object.getOwnPropertyNames(errorDetails), 2);
                    } catch (e) {
                      return String(errorDetails);
                    }
                  })()}
                </pre>
              </div>
            )}
          </div>
        ) : loading && !allTransactions.length ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-700 text-lg">Loading wallet transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">No transactions found.</p>
            <p className="text-gray-500 text-sm">Once you top up, purchase an item, or request a withdrawal, records will appear here.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900">Date & Reference</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900">Method</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900">Type</th>
                    <th className="px-6 py-4 text-right font-semibold text-gray-900">Amount</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((txn) => (
                    <tr key={txn.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {getTxnIcon(txn.amount)}
                          <div>
                            <p className="font-medium text-gray-900">{new Date(txn.created_at).toLocaleDateString('en-NP')}</p>
                            <p className="text-xs text-gray-500 font-mono">{txn.transaction_uuid}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-700 uppercase font-medium">{txn.payment_method}</td>
                      <td className="px-6 py-4">
                        <span className={getTxnTypeBadge(txn.amount)}>
                          {txn.amount < 0 ? 'Debit' : 'Credit'}
                        </span>
                      </td>
                      <td className={`px-6 py-4 text-right font-semibold ${txn.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {txn.amount >= 0 ? '+' : '-'}Rs. {Math.abs(txn.amount).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={getStatusBadge(txn.status)}>{txn.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};