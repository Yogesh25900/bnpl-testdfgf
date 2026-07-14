import React, { useEffect, useState } from 'react';
import { AlertCircle, Calendar, CreditCard, ChevronDown, CheckCircle2 } from 'lucide-react';
import { repaymentsApi, RepaymentItem } from '@/api/repayments.api';
import { useWallet } from '@/hooks/useWallet';
import Swal from 'sweetalert2';

export const PaymentDuePage: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [emiPayments, setEmiPayments] = useState<RepaymentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { fetchBalance } = useWallet();

  const loadRepayments = async () => {
    setIsLoading(true);
    try {
      const response = await repaymentsApi.getMyRepayments();
      const payload = response as unknown as { data: RepaymentItem[] | { data: RepaymentItem[] } };
      setEmiPayments(Array.isArray(payload.data) ? payload.data : payload.data.data || []);
    } catch (err: any) {
      console.error('Failed to load repayments', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRepayments();
  }, []);

  const totalDue = emiPayments.reduce((sum, emi) => sum + emi.installments.reduce((s, i) => (i.status === 'active' || i.status === 'due' || i.status === 'overdue' ? s + i.amount : s), 0), 0);
  const overdueDue = emiPayments.reduce((sum, emi) => sum + emi.installments.reduce((s, i) => (i.status === 'overdue' ? s + i.amount : s), 0), 0);
  const nextPayment = emiPayments
    .map((emi) => ({
      ...emi,
      nextInstallment: emi.installments.find((installment) => installment.status === 'active' || installment.status === 'due' || installment.status === 'overdue'),
    }))
    .filter((emi) => Boolean(emi.nextInstallment))
    .sort((left, right) => String(left.nextInstallment?.dueDate).localeCompare(String(right.nextInstallment?.dueDate)))[0];

  const getStatusBadge = (status: string) => {
    const baseStyles = 'px-3 py-1 rounded-full text-sm font-medium inline-flex items-center gap-1';
    switch (status) {
      case 'paid':
        return (
          <span className={`${baseStyles} bg-green-100 text-green-800`}>
            <CheckCircle2 className="w-4 h-4" />
            Paid
          </span>
        );
      case 'overdue':
        return (
          <span className={`${baseStyles} bg-red-100 text-red-800`}>
            <AlertCircle className="w-4 h-4" />
            Overdue
          </span>
        );
      case 'active':
      case 'due':
        return (
          <span className={`${baseStyles} bg-yellow-100 text-yellow-800`}>
            <AlertCircle className="w-4 h-4" />
            Due
          </span>
        );
      case 'pending':
        return (
          <span className={`${baseStyles} bg-blue-100 text-blue-800`}>
            Pending
          </span>
        );
      default:
        return <span className={`${baseStyles} bg-gray-100 text-gray-800`}>{status}</span>;
    }
  };

  const getEmiStatusColor = (status: string) => {
    switch (status) {
      case 'overdue':
        return 'border-l-red-500';
      case 'active':
      case 'due':
        return 'border-l-yellow-500';
      default:
        return 'border-l-blue-500';
    }
  };

  const getDaysOverdue = (dueDate: string, status: string) => {
    if (status !== 'overdue') return null;
    const today = new Date();
    const due = new Date(dueDate);
    const days = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const handlePayNow = async (repayment: RepaymentItem) => {
    const activeInst = repayment.installments.find((i) => i.status === 'active' || i.status === 'overdue' || i.status === 'pending');
    const amount = activeInst?.amount ?? repayment.remainingAmount;

    const result = await Swal.fire({
      title: `Pay Rs. ${amount.toLocaleString()} now?`,
      html: activeInst
        ? `<div class="text-left"><p class="text-sm text-gray-600">Installment ${activeInst.month} of ${repayment.emiCount}</p><p class="text-sm text-gray-600">Due date: ${activeInst.dueDate}</p></div>`
        : '',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Pay Now',
    });

    if (!result.isConfirmed || !activeInst) return;

    try {
      await repaymentsApi.payRepayment(repayment.id, amount, activeInst.id);
      await Swal.fire({ icon: 'success', title: 'Payment Successful', timer: 1500 });
      await fetchBalance();
      await loadRepayments();
    } catch (err: any) {
      console.error(err);
      Swal.fire({ icon: 'error', title: 'Payment Failed', text: err?.response?.data?.message || 'Unable to process payment' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <CreditCard className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">EMI Payment Due</h1>
          </div>
          <p className="text-gray-600">View and manage your upcoming EMI payments</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Due */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 font-medium">Total Due</p>
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">Rs. {totalDue.toLocaleString()}</p>
            <p className="text-sm text-gray-500 mt-2">Across all EMI plans</p>
          </div>

          {/* Overdue Amount */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-l-red-500">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 font-medium">Overdue Amount</p>
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-red-600">Rs. {overdueDue.toLocaleString()}</p>
            <p className="text-sm text-red-600 mt-2">Action required</p>
          </div>

          {/* Next Payment */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 font-medium">Next Payment Date</p>
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{nextPayment?.dueDate || 'No upcoming due date'}</p>
            <p className="text-sm text-gray-500 mt-2">{nextPayment?.productName || 'All repayments are current'}</p>
          </div>
        </div>

        {/* Overdue Warning */}
        {overdueDue > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 mb-1">Overdue Payment</h3>
              <p className="text-red-700 text-sm">
                You have overdue payments. Please clear them at the earliest to avoid late charges and impact on your credit score.
              </p>
            </div>
          </div>
        )}

        {/* EMI List */}
        <div className="space-y-4">
          {emiPayments.map((emi) => (
            <div
              key={emi.id}
              className={`bg-white rounded-lg shadow border-l-4 ${getEmiStatusColor(emi.status)} overflow-hidden`}
            >
              {/* Main Card */}
              <div
                className="p-6 cursor-pointer hover:bg-gray-50 transition"
                onClick={() => setExpandedId(expandedId === emi.id ? null : emi.id)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{emi.productName}</h3>
                    <p className="text-sm text-gray-600 mb-3">Order ID: {emi.orderId}</p>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-sm font-medium text-gray-700">
                          {emi.paidCount}/{emi.emiCount} Payments Made
                        </p>
                        <p className="text-sm font-medium text-gray-700">
                          Rs. {emi.paidAmount.toLocaleString()} / Rs. {emi.totalAmount.toLocaleString()}
                        </p>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${(emi.paidAmount / emi.totalAmount) * 100}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">MONTHLY AMOUNT</p>
                        <p className="font-semibold text-gray-900">Rs. {emi.monthlyAmount.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">NEXT DUE DATE</p>
                        <p className="font-semibold text-gray-900">{emi.dueDate || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">STATUS</p>
                        {getStatusBadge(emi.status)}
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">REMAINING</p>
                        <p className="font-semibold text-gray-900">Rs. {emi.remainingAmount.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <button onClick={() => handlePayNow(emi)} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition">
                      Pay Now
                    </button>
                    <ChevronDown
                      className={`w-6 h-6 text-gray-400 transition-transform ${
                        expandedId === emi.id ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Expanded Installments */}
              {expandedId === emi.id && (
                <div className="border-t border-gray-200 bg-gray-50 p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Installment Schedule</h4>
                  <div className="space-y-3">
                    {emi.installments.map((installment) => (
                      <div
                        key={installment.id}
                        className="bg-white rounded-lg p-4 flex items-center justify-between"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            Installment {installment.month} of {emi.emiCount}
                          </p>
                          <p className="text-sm text-gray-600">
                            Due: {installment.dueDate}
                            {installment.status === 'overdue' && (
                              <span className="ml-2 text-red-600 font-medium">
                                ({getDaysOverdue(installment.dueDate, installment.status)} days overdue)
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">Rs. {installment.amount.toLocaleString()}</p>
                            {installment.status === 'paid' && (
                              <p className="text-sm text-gray-600">Paid on {installment.paidDate}</p>
                            )}
                          </div>
                          {getStatusBadge(installment.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Information Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-8">
          <h4 className="font-semibold text-gray-900 mb-3">Important Information</h4>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Late payments may result in additional charges and impact your credit score</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>You can pay your EMI through our app, website, or transfer directly to our bank account</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Early payment discounts may be available for certain EMI plans</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Contact support for payment plan modifications or hardship options</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
