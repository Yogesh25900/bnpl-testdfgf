import React, { useEffect, useMemo, useState } from 'react';
import { Wallet, ArrowDown, Check, AlertCircle, Info, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import { useWallet } from '@/hooks/useWallet';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value);

export const BalanceWithdrawalPage: React.FC = () => {
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountType, setAccountType] = useState('Savings');
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    balance,
    withdrawals,
    loading,
    error,
    fetchBalance,
    fetchWithdrawalHistory,
    requestWithdrawal,
  } = useWallet();

  useEffect(() => {
    fetchBalance();
    fetchWithdrawalHistory(20, 0);
  }, [fetchBalance, fetchWithdrawalHistory]);

  const balanceAmount = balance?.balance ?? 0;
  const minWithdrawal = 100;

  const parsedAmount = useMemo(() => Number(withdrawalAmount), [withdrawalAmount]);
  const feeAmount = useMemo(
    () => (Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.ceil(parsedAmount * 0.01) + 10 : 0),
    [parsedAmount],
  );
  const netAmount = useMemo(
    () => (Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount - feeAmount : 0),
    [parsedAmount, feeAmount],
  );

  const withdrawalHistory = withdrawals?.data ?? [];

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!Number.isFinite(parsedAmount) || parsedAmount < minWithdrawal) {
      Swal.fire({ icon: 'warning', title: 'Invalid amount', text: `Withdrawal amount must be at least Rs. ${minWithdrawal}.` });
      return;
    }

    if (parsedAmount > balanceAmount) {
      Swal.fire({ icon: 'error', title: 'Insufficient balance', text: 'You do not have enough wallet balance for this withdrawal.' });
      return;
    }

    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim() || !accountType.trim()) {
      Swal.fire({ icon: 'warning', title: 'Missing details', text: 'Please fill in all bank account details.' });
      return;
    }

    setSubmitting(true);
    try {
      await requestWithdrawal({
        amount: parsedAmount,
        bank_name: bankName.trim(),
        bank_account_number: accountNumber.trim(),
        bank_account_holder: accountHolder.trim(),
        bank_account_type: accountType.trim(),
      });

      setShowSuccess(true);
      setWithdrawalAmount('');
      setBankName('');
      setAccountNumber('');
      setAccountHolder('');
      setAccountType('Savings');
      await fetchBalance();
      await fetchWithdrawalHistory(20, 0);

      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Withdrawal failed',
        text: err?.message || 'Unable to process withdrawal request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const baseStyles = 'px-3 py-1 rounded-full text-sm font-medium';
    switch (status) {
      case 'completed':
        return `${baseStyles} bg-green-100 text-green-800`;
      case 'pending':
        return `${baseStyles} bg-yellow-100 text-yellow-800`;
      case 'failed':
        return `${baseStyles} bg-red-100 text-red-800`;
      case 'cancelled':
        return `${baseStyles} bg-gray-100 text-gray-800`;
      default:
        return `${baseStyles} bg-gray-100 text-gray-800`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Wallet className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Balance Withdrawal</h1>
          </div>
          <p className="text-gray-600">Withdraw your wallet balance to a bank account and track every request in the database.</p>
        </div>

        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-lg p-8 mb-8 text-white">
          <p className="text-blue-100 text-sm mb-2">Available Balance</p>
          <h2 className="text-4xl font-bold mb-6">{loading ? 'Loading...' : `Rs. ${formatCurrency(balanceAmount)}`}</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-blue-200">Min. Withdrawal</p>
              <p className="text-xl font-semibold">Rs. {minWithdrawal}</p>
            </div>
            <div>
              <p className="text-blue-200">Processing Fee</p>
              <p className="text-xl font-semibold">1% + Rs. 10</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="text-sm font-medium text-yellow-800">{error}</p>
              <p className="text-xs text-yellow-700 mt-1">Showing the latest cached values. Try refreshing the page.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Initiate Withdrawal</h3>
                <button
                  type="button"
                  onClick={() => {
                    fetchBalance();
                    fetchWithdrawalHistory(20, 0);
                  }}
                  className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                >
                  <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              {showSuccess && (
                <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-green-900">Withdrawal Requested</p>
                    <p className="text-green-700 text-sm">
                      Your withdrawal has been recorded and the amount has been deducted from your wallet. Status is pending until processed.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleWithdraw} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Withdrawal Amount</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rs.</span>
                    <input
                      type="number"
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      min={minWithdrawal}
                      max={balanceAmount}
                      step="1"
                      className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter amount"
                    />
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    Min: Rs. {minWithdrawal} | Max: Rs. {formatCurrency(balanceAmount)}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g. Nepal Bank Limited"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Holder</label>
                    <input
                      type="text"
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Account holder name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Account number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Type</label>
                    <select
                      value={accountType}
                      onChange={(e) => setAccountType(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Savings">Savings</option>
                      <option value="Current">Current</option>
                    </select>
                  </div>
                </div>

                {withdrawalAmount && Number.isFinite(parsedAmount) && parsedAmount > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Withdrawal Amount:</span>
                        <span className="font-medium">Rs. {formatCurrency(parsedAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Processing Fee (1% + Rs.10):</span>
                        <span className="font-medium text-red-600">- Rs. {formatCurrency(feeAmount)}</span>
                      </div>
                      <div className="border-t border-blue-200 pt-2 flex justify-between font-semibold">
                        <span>You&apos;ll Receive:</span>
                        <span className="text-green-600">Rs. {formatCurrency(netAmount)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || loading || !withdrawalAmount || !bankName || !accountNumber || !accountHolder}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
                >
                  <ArrowDown className="w-5 h-5" />
                  {submitting ? 'Submitting...' : 'Withdraw Now'}
                </button>
              </form>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Withdrawal History</h3>
                <button
                  type="button"
                  onClick={() => fetchWithdrawalHistory(20, 0)}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  Reload
                </button>
              </div>

              {loading && withdrawalHistory.length === 0 ? (
                <div className="text-center py-10 text-gray-500">Loading withdrawal history...</div>
              ) : withdrawalHistory.length === 0 ? (
                <div className="text-center py-10 text-gray-500">No withdrawals yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">Date</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">Amount</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">Net</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">Bank</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {withdrawalHistory.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-600">{new Date(transaction.created_at).toLocaleDateString('en-NP')}</td>
                          <td className="px-4 py-3 font-medium text-gray-900">Rs. {formatCurrency(transaction.amount)}</td>
                          <td className="px-4 py-3 text-gray-900">Rs. {formatCurrency(transaction.net_amount)}</td>
                          <td className="px-4 py-3 text-gray-600">{transaction.bank_name}</td>
                          <td className="px-4 py-3">
                            <span className={getStatusBadge(transaction.status)}>
                              {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-6">
              <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
                Important Information
              </h4>
              <div className="space-y-4 text-sm text-gray-600">
                <div>
                  <p className="font-medium text-gray-900 mb-1">Processing Time</p>
                  <p>Withdrawals are recorded instantly and marked pending until processed.</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-1">Minimum Amount</p>
                  <p>You can withdraw a minimum of Rs. {minWithdrawal}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-1">Processing Fee</p>
                  <p>1% of withdrawal amount + Rs. 10 flat fee</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-1">Balance Updates</p>
                  <p>Your wallet balance is reduced immediately when the withdrawal request is created.</p>
                </div>
                <div className="border-t border-gray-200 pt-4">
                  <p className="font-medium text-gray-900 mb-1">Need Help?</p>
                  <p>Contact support for any withdrawal-related queries</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
