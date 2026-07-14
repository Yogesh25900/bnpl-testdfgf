import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ShoppingCart, Truck, CreditCard, Loader, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import { inventoryApi, InventoryItem } from '@/api/inventory.api';
import { ordersApi } from '@/api/orders.api';
import { useWallet } from '@/hooks/useWallet';
import { useAuth } from '@/hooks/useAuth';
import { getInventoryImage } from '@/utils/product-media';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value);

const DELIVERY_OPTIONS = [
  { id: 'standard', name: 'Standard Delivery', time: '5-7 business days', price: 200, description: 'Regular delivery' },
  { id: 'express', name: 'Express Delivery', time: '2-3 business days', price: 500, description: 'Faster delivery' },
  { id: 'overnight', name: 'Overnight Delivery', time: 'Next day', price: 1500, description: 'Next business day delivery' },
];

type OrderSummary = {
  productPrice: number;
  selectedEmi: { termMonths: number; interestRate: number } | null;
  emiMonthlyAmount: number;
  deliveryPrice: number;
  totalPayable: number;
  upfrontCharge: number;
  remainingDue: number;
  interestAmount: number;
};

export const ShowProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { balance, fetchBalance, loading: walletLoading } = useWallet();
  const [product, setProduct] = useState<InventoryItem | null>(null);
  const [selectedEmi, setSelectedEmi] = useState<{ termMonths: number; interestRate: number } | null>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<string>('standard');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProduct = async () => {
      if (!id) {
        setError('Product not found');
        setLoadingProduct(false);
        return;
      }

      setLoadingProduct(true);
      setError(null);

      try {
        const item = await inventoryApi.getById(id);
        setProduct(item);
        setSelectedEmi(item.emiPlans?.[0] || null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load product details');
        setProduct(null);
      } finally {
        setLoadingProduct(false);
      }
    };

    loadProduct();
    fetchBalance();
  }, [id, fetchBalance]);

  const deliveryOption = useMemo(
    () => DELIVERY_OPTIONS.find((option) => option.id === selectedDelivery),
    [selectedDelivery],
  );

  const productPrice = Number(product?.price ?? 0);
  const interestAmount = selectedEmi ? Number((productPrice * (selectedEmi.interestRate / 100)).toFixed(2)) : 0;
  const totalPayable = selectedEmi ? Number((productPrice + interestAmount).toFixed(2)) : productPrice;
  const emiMonthlyAmount = selectedEmi
    ? Number((totalPayable / selectedEmi.termMonths).toFixed(2))
    : 0;
  const upfrontCharge = Number(((deliveryOption?.price ?? 0) + emiMonthlyAmount).toFixed(2));
  const remainingDue = selectedEmi ? Number((totalPayable - emiMonthlyAmount).toFixed(2)) : 0;

  const orderSummary: OrderSummary = {
    productPrice,
    selectedEmi,
    emiMonthlyAmount,
    deliveryPrice: deliveryOption?.price ?? 0,
    totalPayable,
    upfrontCharge,
    remainingDue,
    interestAmount,
  };

  const isKycVerified = user?.kyc_status === 'verified';

  const handleConfirmOrder = async () => {
    if (!product || !selectedEmi || !deliveryOption) {
      Swal.fire({
        icon: 'warning',
        title: 'Incomplete Selection',
        text: 'Please select both EMI and delivery options',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    if (selectedEmi.termMonths > 1 && !isKycVerified) {
      await Swal.fire({
        icon: 'warning',
        title: 'KYC required',
        text: 'Complete KYC verification before using installment checkout.',
        confirmButtonText: 'Complete KYC',
      }).then((result) => {
        if (result.isConfirmed) {
          navigate('/kyc');
        }
      });
      return;
    }

    if (walletLoading) {
      Swal.fire({
        icon: 'info',
        title: 'Wallet Loading',
        text: 'Please wait for your wallet balance to load.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    const totalAmount = orderSummary.upfrontCharge;

    if ((balance?.balance ?? 0) < totalAmount) {
      const shortfall = totalAmount - (balance?.balance ?? 0);

      Swal.fire({
        icon: 'error',
        title: 'Insufficient Balance',
        html: `
          <div class="text-left">
            <p class="mb-3"><strong>Wallet Balance:</strong> Rs. ${formatCurrency(balance?.balance ?? 0)}</p>
            <p class="mb-4"><strong>Initial Charge:</strong> Rs. ${formatCurrency(totalAmount)}</p>
            <p class="text-red-600 font-semibold mb-4">Shortfall: Rs. ${formatCurrency(shortfall)}</p>
            <p class="text-gray-600 text-sm">Only the first installment plus delivery is charged now. The remaining balance is added to Payment Due.</p>
          </div>
        `,
        confirmButtonText: 'Top Up Wallet',
        cancelButtonText: 'Cancel',
        showCancelButton: true,
        confirmButtonColor: '#10b981',
      }).then((result) => {
        if (result.isConfirmed) {
          navigate('/wallet');
        }
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Confirm Payment',
      html: `
        <div style="text-align: left;">
          <div style="margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 12px;">
              <span style="color: #666;">Product Price:</span>
              <span style="font-weight: 600;">Rs. ${formatCurrency(product.price)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 12px;">
              <span style="color: #666;">Delivery Charge:</span>
              <span style="font-weight: 600;">Rs. ${formatCurrency(deliveryOption.price)}</span>
            </div>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 12px; display: flex; justify-content: space-between;">
              <span style="font-weight: 700;">Total Payable:</span>
              <span style="font-size: 18px; font-weight: 700; color: #10b981;">Rs. ${formatCurrency(orderSummary.totalPayable)}</span>
            </div>
          </div>
          <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
            <p style="font-size: 14px; color: #1e40af; margin: 0;">
              <strong>First Installment:</strong> Rs. ${formatCurrency(emiMonthlyAmount)}
            </p>
            <p style="font-size: 12px; color: #1e3a8a; margin-top: 8px; margin-bottom: 0;">
              Remaining due: Rs. ${formatCurrency(orderSummary.remainingDue)} across ${selectedEmi.termMonths - 1} installments
            </p>
          </div>
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 12px;">
            <p style="font-size: 14px; color: #166534; margin: 0;">
              <strong>Current Wallet Balance:</strong> Rs. ${formatCurrency(balance?.balance ?? 0)}
            </p>
            <p style="font-size: 14px; color: #166534; margin-top: 8px; margin-bottom: 0;">
              <strong>After Checkout:</strong> Rs. ${formatCurrency((balance?.balance ?? 0) - totalAmount)}
            </p>
          </div>
        </div>
      `,
      icon: 'question',
      confirmButtonText: 'Confirm & Pay',
      cancelButtonText: 'Cancel',
      showCancelButton: true,
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#6b7280',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingPayment(true);

    try {
      const checkoutResponse = await ordersApi.checkoutPurchase({
        product_id: product.id,
        quantity: 1,
        delivery_option: selectedDelivery as 'standard' | 'express' | 'overnight',
        emi_term_months: selectedEmi.termMonths,
      });

      const checkoutResult = checkoutResponse.data.data;
      await fetchBalance();

      await Swal.fire({
        icon: 'success',
        title: 'Payment Successful!',
        text: `Order ${checkoutResult.order.order_number} was created and your wallet was updated.`,
        timer: 2000,
        timerProgressBar: true,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      const params = new URLSearchParams({
        orderId: checkoutResult.order.order_number,
        productId: checkoutResult.order.product_id || product.id,
        productName: checkoutResult.order.product_name,
        productPrice: product.price.toString(),
        emiMonthlyAmount: emiMonthlyAmount.toString(),
        emiTermMonths: selectedEmi.termMonths.toString(),
        emiInterestRate: selectedEmi.interestRate.toString(),
        deliveryType: selectedDelivery,
        deliveryPrice: deliveryOption.price.toString(),
        walletBalanceAfter: String(checkoutResult.wallet.balance),
      });

      navigate(`/order/confirmation?${params.toString()}`);
    } catch (error) {
      const message = (error as any)?.response?.data?.message || 'An error occurred while processing your payment. Please try again.';
      Swal.fire({
        icon: 'error',
        title: 'Payment Failed',
        text: Array.isArray(message) ? message.join(', ') : message,
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="min-h-full bg-gradient-to-br from-slate-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="mx-auto animate-spin text-blue-600" size={32} />
          <p className="mt-4 text-gray-600 font-medium">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-full bg-gradient-to-br from-slate-50 to-emerald-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg border border-red-200 p-8 max-w-md w-full text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Product not found</h2>
          <p className="text-gray-600 mb-6">{error || 'The item you are looking for is unavailable.'}</p>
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

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sajilo-canvas py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <button
          onClick={() => navigate('/shop')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6 font-medium transition-colors"
        >
          <ChevronLeft size={20} />
          Back to Shop
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center justify-center bg-gray-100 rounded-xl overflow-hidden h-96">
                  <img
                    src={getInventoryImage(product)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 text-sm font-semibold rounded-full mb-2">
                      {product.category}
                    </span>
                    <h1 className="text-3xl font-bold text-gray-900 mt-2">{product.name}</h1>
                    <p className="text-gray-500 mt-1">SKU: {product.sku}</p>
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <p className="text-gray-600 text-sm mb-4">
                      Purchase directly from live inventory with only the first installment charged now.
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-2">Price</p>
                    <p className="text-4xl font-bold text-emerald-600">Rs. {formatCurrency(Number(product.price))}</p>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-full font-semibold">
                      {product.vendor}
                    </span>
                    <span className={`inline-block px-3 py-1 rounded-full font-semibold ${
                      Number(product.quantity) > 5
                        ? 'bg-green-100 text-green-700'
                        : Number(product.quantity) > 0
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {Number(product.quantity) > 0 ? `${product.quantity} in stock` : 'Out of stock'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-8 border-t border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Key Features</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(product.features || []).map((feature) => (
                    <div key={feature} className="flex items-center gap-2 text-sm text-gray-700">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center gap-3 mb-6">
                <CreditCard size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">EMI Options</h2>
              </div>

              {!isKycVerified && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Installments are locked until your KYC is verified. You can still browse plans, but checkout will redirect you to verification.
                </div>
              )}

              {(product.emiPlans || []).length === 0 ? (
                <p className="text-gray-500 text-sm">No EMI plans available for this product.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(product.emiPlans || []).map((plan) => {
                    const monthlyAmount = Math.round((Number(product.price) * (1 + plan.interestRate / 100)) / plan.termMonths);
                    const isSelected = selectedEmi?.termMonths === plan.termMonths;
                    const requiresKyc = plan.termMonths > 1 && !isKycVerified;

                    return (
                      <button
                        key={plan.termMonths}
                        onClick={() => setSelectedEmi(plan)}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-gray-900">{plan.termMonths} Months</p>
                            <p className="text-sm text-gray-500 mt-1">Rs. {formatCurrency(monthlyAmount)}/month</p>
                          </div>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            isSelected ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
                          }`}>
                            {isSelected && <div className="w-2 h-2 rounded bg-white" />}
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Interest: {plan.interestRate}%</p>
                        <p className="text-xs text-gray-400">Total: Rs. {formatCurrency(monthlyAmount * plan.termMonths)}</p>
                        {requiresKyc && (
                          <p className="mt-2 text-xs font-semibold text-amber-700">KYC required</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center gap-3 mb-6">
                <Truck size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Delivery Options</h2>
              </div>

              <div className="space-y-3">
                {DELIVERY_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSelectedDelivery(option.id)}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                      selectedDelivery === option.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-900">{option.name}</p>
                          <span className="text-sm text-gray-500">({option.time})</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{option.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">Rs. {formatCurrency(option.price)}</p>
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center mt-2 ${
                          selectedDelivery === option.id ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
                        }`}>
                          {selectedDelivery === option.id && <div className="w-2 h-2 rounded bg-white" />}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="sticky top-8 h-fit">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
              <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>

              <div className={`rounded-lg p-3 border ${
                (balance?.balance ?? 0) >= orderSummary.upfrontCharge
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${
                  (balance?.balance ?? 0) >= orderSummary.upfrontCharge
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}>
                  💰 Wallet Balance
                </p>
                <p className={`text-2xl font-bold ${
                  (balance?.balance ?? 0) >= orderSummary.upfrontCharge
                    ? 'text-emerald-600'
                    : 'text-red-600'
                }`}>
                  Rs. {formatCurrency(balance?.balance ?? 0)}
                </p>
                {(balance?.balance ?? 0) < orderSummary.upfrontCharge && (
                  <p className="text-xs text-red-600 mt-2">
                    Insufficient balance. Need Rs. {formatCurrency(orderSummary.upfrontCharge - (balance?.balance ?? 0))} more
                  </p>
                )}
              </div>

              <div className="space-y-4 pb-4 border-b border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Product Price</span>
                  <span className="font-semibold text-gray-900">Rs. {formatCurrency(orderSummary.productPrice)}</span>
                </div>

                {selectedEmi && (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">EMI Plan</span>
                      <span className="font-semibold text-gray-900">{selectedEmi.termMonths} months</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Monthly Payment</span>
                      <span className="font-semibold text-blue-600">Rs. {formatCurrency(orderSummary.emiMonthlyAmount)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Interest ({selectedEmi.interestRate}%)</span>
                      <span className="font-semibold text-gray-900">
                        Rs. {formatCurrency(orderSummary.interestAmount)}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Delivery</span>
                  <span className="font-semibold text-gray-900">Rs. {formatCurrency(orderSummary.deliveryPrice)}</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-4">
                  <span className="text-lg font-bold text-gray-900">Initial Charge</span>
                  <span className="text-lg font-bold text-emerald-600">Rs. {formatCurrency(orderSummary.upfrontCharge)}</span>
                </div>
                {selectedEmi && (
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-xs text-blue-700 font-semibold">First Installment</p>
                    <p className="text-2xl font-bold text-blue-600 mt-1">Rs. {formatCurrency(orderSummary.emiMonthlyAmount)}</p>
                    <p className="text-xs text-blue-600 mt-2">{selectedEmi.termMonths - 1} remaining installments after checkout</p>
                  </div>
                )}
              </div>

              <button
                onClick={handleConfirmOrder}
                disabled={!selectedEmi || !selectedDelivery || processingPayment || walletLoading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {processingPayment ? (
                  <>
                    <Loader size={18} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <ShoppingCart size={18} />
                    Confirm & Proceed to Payment
                  </>
                )}
              </button>

              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-700">
                <p className="font-semibold mb-2">✓ Secure Checkout</p>
                <p>Your payment information is encrypted and processed by the backend checkout flow.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};