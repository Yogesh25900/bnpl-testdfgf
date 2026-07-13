import client from './client';

export interface RepaymentInstallmentItem {
  id: string;
  month: number;
  amount: number;
  dueDate: string;
  status: string;
  paidDate: string | null;
}

export interface RepaymentItem {
  id: string;
  orderId: string;
  orderNumber: string | null;
  productName: string;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  emiCount: number;
  paidCount: number;
  dueDate: string | null;
  status: string;
  monthlyAmount: number;
  installments: RepaymentInstallmentItem[];
}

export const repaymentsApi = {
  getMyRepayments: () => client.get<any, RepaymentItem[]>('/repayments/me'),
  payRepayment: (id: string, amount: number, installmentId?: string) =>
    client.post<any, any>(`/repayments/${id}/pay`, { amount, installment_id: installmentId }),
};
