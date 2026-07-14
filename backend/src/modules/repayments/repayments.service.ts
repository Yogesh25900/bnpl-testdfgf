import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Repayment, RepaymentStatus } from '../../database/entities/repayment.entity';
import { RepaymentInstallment, RepaymentInstallmentStatus } from '../../database/entities/repayment-installment.entity';
import { WalletService } from '../wallet/wallet.service';
import { Order } from '../../database/entities/order.entity';
import { PaymentMethod } from '../../database/entities/payment-transaction.entity';
import { toDateOnlyString } from '../../common/utils/date.util';

@Injectable()
export class RepaymentsService {
  constructor(
    @InjectRepository(Repayment)
    private readonly repaymentRepo: Repository<Repayment>,
    @InjectRepository(RepaymentInstallment)
    private readonly installmentRepo: Repository<RepaymentInstallment>,
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    private readonly walletService: WalletService,
  ) {}

  private normalizeInstallmentStatus(installment: RepaymentInstallment, now: Date) {
    if (installment.status === RepaymentInstallmentStatus.PAID || installment.status === RepaymentInstallmentStatus.CANCELLED) {
      return installment.status;
    }

    if (installment.paid_at) {
      return RepaymentInstallmentStatus.PAID;
    }

    if (new Date(installment.due_date).getTime() < now.getTime()) {
      return RepaymentInstallmentStatus.OVERDUE;
    }

    return installment.status === RepaymentInstallmentStatus.ACTIVE
      ? RepaymentInstallmentStatus.ACTIVE
      : RepaymentInstallmentStatus.PENDING;
  }

  private getDerivedRepaymentStatus(installments: RepaymentInstallment[], now: Date) {
    const normalizedStatuses = installments.map((installment) => this.normalizeInstallmentStatus(installment, now));

    if (normalizedStatuses.length && normalizedStatuses.every((status) => status === RepaymentInstallmentStatus.PAID)) {
      return RepaymentStatus.PAID;
    }

    if (normalizedStatuses.some((status) => status === RepaymentInstallmentStatus.OVERDUE)) {
      return RepaymentStatus.OVERDUE;
    }

    if (normalizedStatuses.some((status) => status === RepaymentInstallmentStatus.ACTIVE || status === RepaymentInstallmentStatus.PENDING)) {
      return RepaymentStatus.DUE;
    }

    return RepaymentStatus.ACTIVE;
  }

  async getMyRepayments(userId: string) {
    const repayments = await this.repaymentRepo.find({ where: { user_id: userId }, order: { created_at: 'DESC' } });
    const installments = await this.installmentRepo.find({ where: { user_id: userId }, order: { installment_number: 'ASC' } });
    const installmentMap = new Map<string, RepaymentInstallment[]>();
    for (const installment of installments) {
      const list = installmentMap.get(installment.repayment_id) || [];
      list.push(installment);
      installmentMap.set(installment.repayment_id, list);
    }
    const now = new Date();

    const results = await Promise.all(
      repayments.map(async (repayment) => {
        const order = await this.orderRepo.findOne({ where: { id: repayment.order_id } });
        const repaymentInstallments = installmentMap.get(repayment.id) || [];
        const monthly = repayment.installment_amount
          ? Number(repayment.installment_amount)
          : Number((Number(repayment.total_amount) / Math.max(repayment.installment_count, 1)).toFixed(2));
        const paidAmount = repaymentInstallments.reduce((sum, installment) => sum + Number(installment.paid_amount), 0);
        const paidCount = repaymentInstallments.filter((installment) => this.normalizeInstallmentStatus(installment, now) === RepaymentInstallmentStatus.PAID).length;
        const nextInstallment = repaymentInstallments.find((installment) => {
          const normalized = this.normalizeInstallmentStatus(installment, now);
          return normalized === RepaymentInstallmentStatus.ACTIVE || normalized === RepaymentInstallmentStatus.PENDING || normalized === RepaymentInstallmentStatus.OVERDUE;
        });

        return {
          id: repayment.id,
          orderId: repayment.order_id,
          orderNumber: order?.order_number ?? null,
          productName: order?.product_name ?? 'Unknown Product',
          principalAmount: Number(repayment.principal_amount),
          interestAmount: Number(repayment.interest_amount),
          totalAmount: Number(repayment.total_amount),
          paidAmount,
          remainingAmount: Number((Number(repayment.total_amount) - paidAmount).toFixed(2)),
          emiCount: repayment.installment_count,
          paidCount,
          dueDate: toDateOnlyString(nextInstallment?.due_date),
          status: this.getDerivedRepaymentStatus(repaymentInstallments, now),
          monthlyAmount: monthly,
          installments: repaymentInstallments.map((installment) => {
            const normalizedStatus = this.normalizeInstallmentStatus(installment, now);
            return {
              id: installment.id,
              month: installment.installment_number,
              amount: Number(installment.amount),
              dueDate: toDateOnlyString(installment.due_date),
              status: normalizedStatus,
              paidDate: toDateOnlyString(installment.paid_at),
            };
          }),
        };
      }),
    );

    return results;
  }

  async payRepayment(userId: string, repaymentId: string, amount: number, installmentId?: string) {
    const repayment = await this.repaymentRepo.findOne({ where: { id: repaymentId } });
    if (!repayment) throw new NotFoundException('Repayment not found');
    if (repayment.user_id !== userId) throw new BadRequestException('Not authorized');

    const installments = await this.installmentRepo.find({ where: { repayment_id: repaymentId, user_id: userId }, order: { installment_number: 'ASC' } });
    const targetInstallment = installmentId
      ? installments.find((installment) => installment.id === installmentId)
      : installments.find((installment) => installment.status !== RepaymentInstallmentStatus.PAID);

    if (!targetInstallment) {
      throw new NotFoundException('Installment not found');
    }

    const dueAmount = Number((Number(targetInstallment.amount) - Number(targetInstallment.paid_amount)).toFixed(2));
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    if (Number(parsedAmount.toFixed(2)) !== Number(dueAmount.toFixed(2))) {
      throw new BadRequestException('Installment amount must match the due amount');
    }

    const transactionUuid = uuidv4();
    await this.walletService.deductBalance(userId, dueAmount, PaymentMethod.INSTALLMENT, transactionUuid);

    targetInstallment.paid_amount = dueAmount;
    targetInstallment.status = RepaymentInstallmentStatus.PAID;
    targetInstallment.paid_at = new Date();
    targetInstallment.transaction_uuid = transactionUuid;
    await this.installmentRepo.save(targetInstallment);

    const now = new Date();
    const updatedInstallments = installments.map((installment) =>
      installment.id === targetInstallment.id
        ? targetInstallment
        : installment,
    );
    const amountPaid = updatedInstallments.reduce((sum, installment) => sum + Number(installment.paid_amount), 0);
    repayment.amount_paid = amountPaid;
    repayment.remaining_amount = Number((Number(repayment.total_amount) - amountPaid).toFixed(2));
    repayment.status = this.getDerivedRepaymentStatus(updatedInstallments, now);
    repayment.next_due_date = updatedInstallments.find((installment) => {
      const normalized = this.normalizeInstallmentStatus(installment, now);
      return normalized === RepaymentInstallmentStatus.ACTIVE || normalized === RepaymentInstallmentStatus.PENDING || normalized === RepaymentInstallmentStatus.OVERDUE;
    })?.due_date ?? null;

    await this.repaymentRepo.save(repayment);

    return {
      id: repayment.id,
      total_amount: Number(repayment.total_amount),
      principal_amount: Number(repayment.principal_amount),
      interest_amount: Number(repayment.interest_amount),
      amount_paid: Number(repayment.amount_paid),
      remaining_amount: Number(repayment.remaining_amount),
      status: repayment.status,
      next_due_date: repayment.next_due_date,
      installment: {
        id: targetInstallment.id,
        installment_number: targetInstallment.installment_number,
        amount: Number(targetInstallment.amount),
        paid_amount: Number(targetInstallment.paid_amount),
        due_date: targetInstallment.due_date,
        status: targetInstallment.status,
        paid_at: targetInstallment.paid_at,
      },
    };
  }
}
