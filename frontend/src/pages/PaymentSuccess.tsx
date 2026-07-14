import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Check, Loader, AlertCircle, Clock } from 'lucide-react';
import { walletApi } from '../api/wallet.api';
import { useAuthStore } from '../store/auth.store';

export const PaymentSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [refId, setRefId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processEsewaResponse = async () => {
      try {
        const rawData = searchParams.get('data');
        const decodedData = rawData
          ? JSON.parse(
              typeof window !== 'undefined' ? window.atob(rawData) : atob(rawData),
            )
          : null;

        const esewaStatus = searchParams.get('status') || decodedData?.status || null;
        const totalAmount = searchParams.get('total_amount') || decodedData?.total_amount || null;
        const transactionUuid =
          searchParams.get('transaction_uuid') || decodedData?.transaction_uuid || null;
        const callbackRefId =
          searchParams.get('refId') ||
          searchParams.get('ref_id') ||
          decodedData?.refId ||
          decodedData?.transaction_code ||
          null;

        setAmount(totalAmount);
        setRefId(callbackRefId);
        setStatus(esewaStatus);

        if (!transactionUuid) {
          setError('Missing transaction details from eSewa callback');
          setLoading(false);
          return;
        }

        if (esewaStatus === 'CANCELED' || esewaStatus === 'CANCELLED') {
          navigate(`/wallet/payment-failed?reason=Payment canceled by user`);
          return;
        }

        if (esewaStatus !== 'COMPLETE' && esewaStatus !== 'SUCCESS') {
          setError(`Payment status is ${esewaStatus || 'unknown'}`);
          setLoading(false);
          return;
        }

        const verification = await walletApi.verifyPayment(
          transactionUuid,
          callbackRefId || transactionUuid,
        );
        if (!verification.success) {
          throw new Error('Wallet verification failed');
        }

        useAuthStore.getState().setWalletBalance(verification.wallet.balance);

        setLoading(false);
        setTimeout(() => {
          navigate('/wallet');
        }, 2000);
      } catch (err: any) {
        console.error('Error processing eSewa response:', err);
        setError(err.response?.data?.message || err.message || 'Could not verify payment');
        setLoading(false);
      }
    };

    processEsewaResponse();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
        {status === 'COMPLETE' && !error ? (
          <>
            <Check className="mx-auto mb-4 text-green-600" size={64} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
            <p className="text-gray-600 mb-4">Your wallet has been credited.</p>
            {amount && <p className="text-2xl font-bold text-green-600 mb-6">NPR {amount}</p>}
            {refId && <p className="text-xs text-gray-500 mb-6">Ref ID: {refId}</p>}
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
            <p className="text-gray-500 text-sm mt-4">Redirecting to wallet...</p>
          </>
        ) : status === 'PENDING' ? (
          <>
            <Clock className="mx-auto mb-4 text-yellow-600 animate-spin" size={64} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Pending</h1>
            <p className="text-gray-600 mb-4">Your payment is being processed.</p>
            {amount && <p className="text-2xl font-bold text-yellow-600 mb-6">NPR {amount}</p>}
            <p className="text-sm text-gray-600 mb-6">Please wait while we confirm your payment. This may take a few moments.</p>
            <button
              onClick={() => navigate('/wallet')}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              Check Wallet
            </button>
          </>
        ) : status === 'NOT_FOUND' ? (
          <>
            <AlertCircle className="mx-auto mb-4 text-orange-600" size={64} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Not Found</h1>
            <p className="text-gray-600 mb-6">Your session may have expired. Please try again.</p>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/wallet')}
                className="w-full px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                Return to Wallet
              </button>
              <button
                onClick={() => navigate('/wallet')}
                className="w-full px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium"
              >
                Try Again
              </button>
            </div>
          </>
        ) : error ? (
          <>
            <AlertCircle className="mx-auto mb-4 text-red-600" size={64} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => navigate('/wallet')}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              Back to Wallet
            </button>
          </>
        ) : loading ? (
          <>
            <Loader className="animate-spin mx-auto mb-4 text-green-600" size={48} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verifying Payment...</h1>
            <p className="text-gray-600">Please wait while we confirm your eSewa payment</p>
          </>
        ) : (
          <>
            <AlertCircle className="mx-auto mb-4 text-red-600" size={64} />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Unable to Process</h1>
            <p className="text-gray-600 mb-6">An unexpected error occurred. Please try again.</p>
            <button
              onClick={() => navigate('/wallet')}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              Back to Wallet
            </button>
          </>
        )}
      </div>
    </div>
  );
};
