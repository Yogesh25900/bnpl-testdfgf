import React, { useEffect, useState } from 'react';
import { TopupModal } from '../components/TopupModal';
import { Wallet as WalletIcon, Plus, TrendingDown, TrendingUp, AlertCircle } from 'lucide-react';
import { useWallet } from '../hooks/useWallet';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';

export const WalletPage: React.FC = () => {
  const [isTopupModalOpen, setIsTopupModalOpen] = useState(false);
  const [transactionPage, setTransactionPage] = useState(0);
  const { balance, transactions, loading, error, errorDetails, fetchBalance, fetchTransactionHistory } = useWallet();
  // Scoping is the server's job now (scope=wallet). The old client-side filter
  // — amount > 0 || payment_method === 'esewa' — also hid every withdrawal,
  // since those carry a negative amount.
  const walletTransactions = transactions?.data ?? [];
  const safeBalance = balance ?? {
    id: '',
    user_id: '',
    balance: 0,
    total_topup: 0,
    total_spent: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchBalance();
    // Wallet-only: top-ups and withdrawals. BNPL purchases and installment
    // repayments belong on the Transaction History page, not here.
    fetchTransactionHistory(20, 0, 'wallet');
  }, [fetchBalance, fetchTransactionHistory, isAuthenticated]);

  const handleLoadMore = () => {
    const nextPage = transactionPage + 1;
    setTransactionPage(nextPage);
    fetchTransactionHistory(20, nextPage * 20, 'wallet');
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'initiated':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <>
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <WalletIcon className="text-blue-600" size={32} />
              <h1 className="text-3xl font-bold text-gray-900">My Wallet</h1>
            </div>
            <button
              onClick={() => setIsTopupModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              <Plus size={20} />
              Add Funds
            </button>
          </div>
          {!isAuthenticated && (
            <div className="mb-8 p-6 bg-white rounded-lg shadow">
              <p className="text-gray-700">Please <Link to="/login" className="text-blue-600 underline">log in</Link> to view your wallet and transactions.</p>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <>
              <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="text-sm font-medium text-yellow-800">{error}</p>
                  <p className="text-xs text-yellow-700 mt-1">Showing cached balance. Try refreshing the page.</p>
                </div>
              </div>
              {errorDetails && (
                <div className="mb-6 rounded-md bg-gray-50 border border-gray-100 p-3 text-xs text-left text-gray-700">
                  <div className="font-semibold mb-1">Error details</div>
                  <pre className="whitespace-pre-wrap break-words">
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
            </>
          )}

          {/* Wallet Balance Card */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-lg shadow-lg p-8 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Current Balance */}
              <div>
                <p className="text-blue-100 text-sm font-medium mb-2">Current Balance</p>
                <p className="text-4xl font-bold mb-2">
                  {loading ? '...' : `NPR ${(safeBalance.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                </p>
                <p className="text-blue-100 text-xs">Available to spend</p>
              </div>

              {/* Total Top-up */}
              <div>
                <p className="text-blue-100 text-sm font-medium mb-2">Total Added</p>
                <div className="flex items-center gap-2">
                  <TrendingUp size={24} />
                  <p className="text-3xl font-bold">
                    {loading ? '...' : `NPR ${(safeBalance.total_topup || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  </p>
                </div>
              </div>

              {/* Total Spent */}
              <div>
                <p className="text-blue-100 text-sm font-medium mb-2">Total Spent</p>
                <div className="flex items-center gap-2">
                  <TrendingDown size={24} />
                  <p className="text-3xl font-bold">
                    {loading ? '...' : `NPR ${(safeBalance.total_spent || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-8">
              {error}
            </div>
          )}

          {/* Transaction History */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Transaction History</h2>

            {loading && !walletTransactions.length ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="text-gray-600 mt-4">Loading transactions...</p>
              </div>
            ) : !walletTransactions || walletTransactions.length === 0 ? (
              <div className="text-center py-12">
                <WalletIcon size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">No transactions yet</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Payment Method</th>
                        <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Transaction ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {walletTransactions.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {formatDate(transaction.created_at)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                            {transaction.payment_method.toUpperCase()}
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-right">
                            NPR {transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeColor(transaction.status)}`}>
                              {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 font-mono text-xs">
                            {transaction.esewa_transaction_id || transaction.transaction_uuid.substring(0, 8) + '...'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Load More Button */}
                {(transactions?.total ?? 0) > (transactionPage + 1) * 20 && (
                  <div className="text-center mt-6">
                    <button
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="px-6 py-2 text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50"
                    >
                      Load More Transactions
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <TopupModal isOpen={isTopupModalOpen} onClose={() => setIsTopupModalOpen(false)} />
  </>
  );
};
