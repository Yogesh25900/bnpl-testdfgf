import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Home, ShoppingBag, AlertCircle } from 'lucide-react';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value);

interface OrderDetails {
  productId: string;
  productName: string;
  productPrice: number;
  emiMonthlyAmount: number;
  emiTermMonths: number;
  emiInterestRate: number;
  totalEmiAmount: number;
  deliveryType: string;
  deliveryPrice: number;
  totalPrice: number;
  walletBalanceAfter?: number;
  orderId: string;
  timestamp: string;
}

export const OrderConfirmationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const orderId = searchParams.get('orderId');
    const productId = searchParams.get('productId');
    const productName = searchParams.get('productName');
    const productPrice = searchParams.get('productPrice');
    const emiMonthlyAmount = searchParams.get('emiMonthlyAmount');
    const emiTermMonths = searchParams.get('emiTermMonths');
    const emiInterestRate = searchParams.get('emiInterestRate');
    const deliveryType = searchParams.get('deliveryType');
    const deliveryPrice = searchParams.get('deliveryPrice');
    const walletBalanceAfter = searchParams.get('walletBalanceAfter');

    if (
      orderId &&
      productId &&
      productName &&
      productPrice &&
      emiMonthlyAmount &&
      emiTermMonths &&
      deliveryType &&
      deliveryPrice
    ) {
      const productPriceNum = parseInt(productPrice);
      const emiMonthlyNum = parseInt(emiMonthlyAmount);
      const emiTermNum = parseInt(emiTermMonths);
      const deliveryPriceNum = parseInt(deliveryPrice);
      const emiInterestNum = parseFloat(emiInterestRate || '0');

      const totalEmiAmount = emiMonthlyNum * emiTermNum;

      setOrderDetails({
        orderId,
        productId,
        productName,
        productPrice: productPriceNum,
        emiMonthlyAmount: emiMonthlyNum,
        emiTermMonths: emiTermNum,
        emiInterestRate: emiInterestNum,
        totalEmiAmount,
        deliveryType,
        deliveryPrice: deliveryPriceNum,
        totalPrice: productPriceNum + deliveryPriceNum,
        walletBalanceAfter: walletBalanceAfter ? parseInt(walletBalanceAfter, 10) : undefined,
        timestamp: new Date().toISOString(),
      });
    }

    setLoading(false);
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin">
            <div className="w-12 h-12 border-4 border-gray-300 border-t-blue-600 rounded-full" />
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-blue-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg border border-red-200 p-8 max-w-md w-full">
          <div className="flex justify-center mb-4">
            <AlertCircle size={48} className="text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-4">Invalid Order</h2>
          <p className="text-gray-600 text-center mb-6">
            We couldn't find the order details. Please try again.
          </p>
          <button
            onClick={() => navigate('/shop')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  const deliveryOptions: { [key: string]: string } = {
    standard: 'Standard Delivery (5-7 business days)',
    express: 'Express Delivery (2-3 business days)',
    overnight: 'Overnight Delivery (Next day)',
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-blue-50 py-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        {/* Success Icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
              <Check size={48} className="text-green-600" />
            </div>
            <div className="absolute inset-0 w-24 h-24 rounded-full border-4 border-green-200 animate-pulse" />
          </div>
        </div>

        {/* Confirmation Message */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">Order Confirmed!</h1>
          <p className="text-xl text-gray-600 mb-2">
            Your payment has been successfully deducted from your wallet
          </p>
          <p className="text-sm text-gray-500">
            Order ID: <span className="font-mono font-semibold text-gray-700">{orderDetails.orderId}</span>
          </p>
        </div>

        {/* Order Details Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Order Details</h2>

          <div className="space-y-6">
            {/* Product Section */}
            <div className="pb-6 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                Product Information
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Product</span>
                  <span className="text-gray-900 font-semibold">{orderDetails.productName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Product Price</span>
                  <span className="text-gray-900 font-semibold">
                    Rs. {formatCurrency(orderDetails.productPrice)}
                  </span>
                </div>
              </div>
            </div>

            {/* EMI Section */}
            <div className="pb-6 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                EMI Plan Details
              </h3>
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 mb-4">
                <p className="text-sm text-blue-700 font-semibold mb-1">Monthly Payment</p>
                <p className="text-3xl font-bold text-blue-600">
                  Rs. {formatCurrency(orderDetails.emiMonthlyAmount)}
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">EMI Term</span>
                  <span className="text-gray-900 font-semibold">{orderDetails.emiTermMonths} months</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Interest Rate</span>
                  <span className="text-gray-900 font-semibold">{orderDetails.emiInterestRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Total EMI Amount</span>
                  <span className="text-gray-900 font-semibold">
                    Rs. {formatCurrency(orderDetails.totalEmiAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Section */}
            <div className="pb-6 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                Delivery Information
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Delivery Type</span>
                  <span className="text-gray-900 font-semibold">
                    {deliveryOptions[orderDetails.deliveryType] || orderDetails.deliveryType}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700 font-medium">Delivery Charge</span>
                  <span className="text-gray-900 font-semibold">
                    Rs. {formatCurrency(orderDetails.deliveryPrice)}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Payment Section */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                Payment Summary
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Product Price</span>
                  <span>Rs. {formatCurrency(orderDetails.productPrice)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charge</span>
                  <span>Rs. {formatCurrency(orderDetails.deliveryPrice)}</span>
                </div>
                <div className="bg-gradient-to-r from-emerald-50 to-blue-50 rounded-lg p-4 flex justify-between border border-emerald-200 mt-4">
                  <span className="font-bold text-gray-900">Total Deducted from Wallet</span>
                  <span className="text-2xl font-bold text-emerald-600">
                    Rs. {formatCurrency(orderDetails.totalPrice)}
                  </span>
                </div>
                {orderDetails.walletBalanceAfter !== undefined && (
                  <div className="mt-4 flex justify-between text-sm">
                    <span className="text-gray-700 font-medium">Wallet Balance After Purchase</span>
                    <span className="font-semibold text-gray-900">
                      Rs. {formatCurrency(orderDetails.walletBalanceAfter)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info Messages */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
            <p className="text-sm text-blue-700">
              <span className="font-semibold">💳 EMI Payments:</span> Your first EMI payment is due within 30 days
            </p>
          </div>
          <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-4">
            <p className="text-sm text-emerald-700">
              <span className="font-semibold">📦 Tracking:</span> You'll receive a tracking number via email
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => navigate('/wallet')}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-lg transition-all shadow-sm"
          >
            <Home size={18} />
            View Wallet
          </button>
          <button
            onClick={() => navigate('/my-orders')}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-sm"
          >
            <ShoppingBag size={18} />
            View Orders
          </button>
          <button
            onClick={() => navigate('/shop')}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 font-semibold rounded-lg transition-colors"
          >
            <ShoppingBag size={18} />
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};
