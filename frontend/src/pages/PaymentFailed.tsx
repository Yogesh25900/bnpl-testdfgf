import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AlertCircle, XCircle } from 'lucide-react';

export const PaymentFailedPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);

  useEffect(() => {
    const processEsewaError = () => {
      // eSewa sends these parameters back after payment failure
      const esewaStatus = searchParams.get('status');
      const totalAmount = searchParams.get('total_amount');
      const errorCode = searchParams.get('code');
      const reason = searchParams.get('reason');

      setStatus(esewaStatus);
      setAmount(totalAmount);

      // Auto redirect after 6 seconds
      const timer = setTimeout(() => {
        navigate('/wallet');
      }, 6000);

      return () => clearTimeout(timer);
    };

    processEsewaError();
  }, [navigate, searchParams]);

  const getFailureMessage = (): string => {
    const status = searchParams.get('status');
    const errorCode = searchParams.get('code');

    if (errorCode === '0') {
      return 'eSewa service is currently unavailable. Please try again later.';
    }

    switch (status) {
      case 'CANCELED':
        return 'You have canceled the payment. Please try again if you wish to proceed.';
      case 'NOT_FOUND':
        return 'Your payment session has expired. Please try again.';
      case 'FULL_REFUND':
        return 'Your payment has been fully refunded.';
      case 'PARTIAL_REFUND':
        return 'Your payment has been partially refunded.';
      default:
        return 'Unfortunately, your payment could not be processed. Please try again.';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
        <XCircle className="mx-auto mb-4 text-red-600" size={64} />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Failed</h1>
        <p className="text-gray-600 mb-4">{getFailureMessage()}</p>

        {amount && (
          <p className="text-xl font-bold text-red-600 mb-6">Amount: NPR {amount}</p>
        )}

        {status && (
          <p className="text-xs text-gray-500 mb-6">Status: {status}</p>
        )}

        <div className="space-y-3">
          <button
            onClick={() => navigate('/wallet')}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            Return to Wallet
          </button>
          <button
            onClick={() => window.history.back()}
            className="w-full px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium transition-colors"
          >
            Go Back
          </button>
        </div>

        <p className="text-gray-500 text-sm mt-6">Redirecting to wallet in 6 seconds...</p>
      </div>
    </div>
  );
};
