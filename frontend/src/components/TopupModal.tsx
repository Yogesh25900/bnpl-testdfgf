import React, { useEffect, useMemo, useState } from 'react';
import { X, Loader2, ExternalLink, CreditCard } from 'lucide-react';
import { walletApi, TopupInitiateResponse } from '../api/wallet.api';
import { EsewaForm } from './EsewaForm';

interface TopupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TopupModal: React.FC<TopupModalProps> = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState('500');
  const [paymentRequest, setPaymentRequest] = useState<TopupInitiateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = useMemo(() => Number(amount), [amount]);

  useEffect(() => {
    if (!isOpen) {
      setLoading(false);
      setAmount('500');
      setPaymentRequest(null);
      setError(null);
    }
  }, [isOpen]);

  const handleEsewaTopup = async () => {
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await walletApi.initiateTopup(parsedAmount);
      setPaymentRequest(response);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('Session expired. Please log in again, then try top-up.');
        return;
      }

      setError(err.response?.data?.message || 'Failed to start eSewa payment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  if (paymentRequest) {
    return (
      <EsewaForm
        paymentUrl={paymentRequest.payment_url}
        isSubmitting={false}
        formData={paymentRequest.form_data}
      />
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-bold text-gray-800">Add Funds to Wallet</h2>
            <button
              onClick={onClose}
              disabled={loading}
              className="text-gray-500 hover:text-gray-700 disabled:opacity-50"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Click "Continue to eSewa" button below</li>
                <li>Enter your desired amount on eSewa's secure portal</li>
                <li>Complete the payment using your eSewa credentials</li>
                <li>Your wallet will be updated automatically</li>
              </ol>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Merchant Code:</span> EPAYTEST (Test Mode)
              </p>
              <p className="text-xs text-gray-500 mt-2">
                The backend will create the signed eSewa request using the sandbox credentials.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Top-up Amount (NPR)</label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="number"
                  min="10"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter amount"
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">Minimum NPR 10.</p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Buttons */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleEsewaTopup}
                disabled={loading}
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  <>
                    <ExternalLink size={20} />
                    Continue to eSewa
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                disabled={loading}
                className="w-full px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            </div>

            <p className="text-xs text-gray-500 text-center">
              Your connection to eSewa is secure and encrypted. We never store your payment details.
            </p>
          </div>
        </div>
      </div>
    </>
  );
};
