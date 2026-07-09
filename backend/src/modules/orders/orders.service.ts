import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order, OrderStatus } from '../../database/entities/order.entity';
import { Repayment, RepaymentStatus } from '../../database/entities/repayment.entity';
import { RepaymentInstallment, RepaymentInstallmentStatus } from '../../database/entities/repayment-installment.entity';
import { InventoryItem, InventoryStatus } from '../../database/entities/inventory.entity';
import { Wallet } from '../../database/entities/wallet.entity';
import { PaymentMethod, PaymentStatus, PaymentTransaction } from '../../database/entities/payment-transaction.entity';
import { CreateOrderDto } from './dtos/create-order.dto';
import { CheckoutPurchaseDto } from './dtos/checkout-purchase.dto';
import { v4 as uuidv4 } from 'uuid';
import { User, KycStatus } from '../../database/entities/user.entity';

@Injectable()
export class OrdersService {
  private readonly deliveryPrices: Record<'standard' | 'express' | 'overnight', number> = {
    standard: 200,
    express: 500,
    overnight: 1500,
  };

  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @InjectRepository(Repayment)
    private readonly repaymentRepo: Repository<Repayment>,
    @InjectRepository(InventoryItem)
    private readonly inventoryRepo: Repository<InventoryItem>,
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(PaymentTransaction)
    private readonly paymentTransactionRepo: Repository<PaymentTransaction>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  private buildOrderNumber() {
    return `ORD-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
  }

  private mapOrder(order: Order) {
    return {
      id: order.id,
      order_number: order.order_number,
      product_name: order.product_name,
      product_id: order.product_id,
      items_count: order.items_count,
      total_amount: Number(order.total_amount),
      payment_method: order.payment_method,
      status: order.status,
      delivery_address: order.delivery_address,
      delivery_date: order.delivery_date,
      created_at: order.created_at,
      updated_at: order.updated_at,
    };
  }

  private mapWallet(wallet: Wallet) {
    return {
      id: wallet.id,
      user_id: wallet.user_id,
      balance: Number(wallet.balance),
      total_topup: Number(wallet.total_topup),
      total_spent: Number(wallet.total_spent),
      created_at: wallet.created_at,
      updated_at: wallet.updated_at,
    };
  }

  private resolveDeliveryOption(value?: string) {
    if (!value) {
      return 'standard' as const;
    }

    if (value in this.deliveryPrices) {
      return value as keyof typeof this.deliveryPrices;
    }

    throw new BadRequestException('Invalid delivery option');
  }

  private resolveEmiPlan(item: InventoryItem, termMonths?: number) {
    const plans = item.emiPlans || [];

    if (!plans.length) {
      return { termMonths: 1, interestRate: 0 };
    }

    if (!termMonths) {
      return plans[0];
    }

    const selectedPlan = plans.find((plan) => Number(plan.termMonths) === Number(termMonths));
    if (!selectedPlan) {
      throw new BadRequestException('Selected EMI plan is not available for this product');
    }

    return selectedPlan;
  }

  async checkoutPurchase(userId: string, dto: CheckoutPurchaseDto) {
    const quantity = Number(dto.quantity || 1);

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (Number(dto.emi_term_months || 1) > 1 && user.kyc_status !== KycStatus.VERIFIED) {
      throw new BadRequestException('KYC verification is required before buying with installments.');
    }

    return this.dataSource.transaction(async (manager) => {
      const inventoryRepo = manager.getRepository(InventoryItem);
      const walletRepo = manager.getRepository(Wallet);
      const orderRepo = manager.getRepository(Order);
      const repaymentRepo = manager.getRepository(Repayment);
      const installmentRepo = manager.getRepository(RepaymentInstallment);
      const transactionRepo = manager.getRepository(PaymentTransaction);

      const item = await inventoryRepo.findOne({ where: { id: dto.product_id } });

      if (!item || item.status !== InventoryStatus.ACTIVE) {
        throw new NotFoundException('Inventory item not found');
      }

      if (Number(item.quantity) < quantity) {
        throw new BadRequestException('Insufficient inventory stock');
      }

      const deliveryOption = this.resolveDeliveryOption(dto.delivery_option);
      const deliveryPrice = this.deliveryPrices[deliveryOption];
      const emiPlan = this.resolveEmiPlan(item, dto.emi_term_months);

      const productSubtotal = Number((Number(item.price) * quantity).toFixed(2));
      const principalAmount = productSubtotal;
      const interestAmount = Number((principalAmount * Number(emiPlan.interestRate || 0) / 100).toFixed(2));
      const totalPayable = Number((principalAmount + interestAmount).toFixed(2));
      const installmentCount = Math.max(Number(emiPlan.termMonths || 1), 1);
      const baseInstallmentAmount = Number((totalPayable / installmentCount).toFixed(2));
      const installmentSchedule = Array.from({ length: installmentCount }).map((_, index) => {
        const installmentNumber = index + 1;
        const amount = installmentNumber === installmentCount
          ? Number((totalPayable - baseInstallmentAmount * (installmentCount - 1)).toFixed(2))
          : baseInstallmentAmount;

        return {
          installmentNumber,
          amount,
          dueDate: new Date(Date.now() + index * 30 * 24 * 60 * 60 * 1000),
        };
      });
      const firstInstallment = installmentSchedule[0];
      const walletDeduction = Number((firstInstallment.amount + deliveryPrice).toFixed(2));

      let wallet = await walletRepo.findOne({ where: { user_id: userId } });
      if (!wallet) {
        wallet = walletRepo.create({
          user_id: userId,
          balance: 0,
          total_topup: 0,
          total_spent: 0,
        });
      }

      if (Number(wallet.balance) < walletDeduction) {
        throw new BadRequestException('Insufficient wallet balance');
      }

      wallet.balance = Number(wallet.balance) - walletDeduction;
      wallet.total_spent = Number(wallet.total_spent) + walletDeduction;
      const savedWallet = await walletRepo.save(wallet);

      item.quantity = Number(item.quantity) - quantity;
      await inventoryRepo.save(item);

      const order = orderRepo.create({
        user_id: userId,
        order_number: this.buildOrderNumber(),
        product_name: item.name,
        product_id: item.id,
        items_count: quantity,
        total_amount: Number((productSubtotal + deliveryPrice).toFixed(2)),
        payment_method: 'wallet',
        status: OrderStatus.PROCESSING,
        delivery_address: dto.delivery_address || null,
        delivery_date: new Date(Date.now() + (deliveryOption === 'express' ? 3 : deliveryOption === 'overnight' ? 1 : 7) * 24 * 60 * 60 * 1000),
      });

      const savedOrder = await orderRepo.save(order);

      const repayment = repaymentRepo.create({
        user_id: userId,
        order_id: savedOrder.id,
        total_amount: totalPayable,
        principal_amount: principalAmount,
        interest_amount: interestAmount,
        installment_amount: baseInstallmentAmount,
        amount_paid: Number(firstInstallment.amount.toFixed(2)),
        remaining_amount: Number((totalPayable - firstInstallment.amount).toFixed(2)),
        down_payment_amount: Number(firstInstallment.amount.toFixed(2)),
        installment_count: installmentCount,
        next_due_date: installmentSchedule[1]?.dueDate ?? null,
        status: installmentCount > 1 ? RepaymentStatus.ACTIVE : RepaymentStatus.PAID,
      });

      const savedRepayment = await repaymentRepo.save(repayment);

      const installmentRows = installmentSchedule.map((scheduleItem, index) =>
        installmentRepo.create({
          user_id: userId,
          order_id: savedOrder.id,
          repayment_id: savedRepayment.id,
          installment_number: scheduleItem.installmentNumber,
          amount: scheduleItem.amount,
          paid_amount: index === 0 ? scheduleItem.amount : 0,
          principal_amount: Number((principalAmount / installmentCount).toFixed(2)),
          interest_amount: Number((interestAmount / installmentCount).toFixed(2)),
          due_date: scheduleItem.dueDate,
          status: index === 0 ? RepaymentInstallmentStatus.PAID : RepaymentInstallmentStatus.PENDING,
          paid_at: index === 0 ? new Date() : null,
          transaction_uuid: index === 0 ? uuidv4() : null,
        }),
      );

      const savedInstallments = await installmentRepo.save(installmentRows);
      const initialTransactionUuid = savedInstallments[0]?.transaction_uuid || uuidv4();

      const transaction = transactionRepo.create({
        user_id: userId,
        transaction_uuid: initialTransactionUuid,
        payment_method: PaymentMethod.INSTALLMENT,
        amount: -walletDeduction,
        status: PaymentStatus.SUCCESS,
      });
      const savedTransaction = await transactionRepo.save(transaction);

      return {
        order: this.mapOrder(savedOrder),
        wallet: this.mapWallet(savedWallet),
        repayment: {
          id: savedRepayment.id,
          order_id: savedRepayment.order_id,
          total_amount: Number(savedRepayment.total_amount),
          principal_amount: Number(savedRepayment.principal_amount),
          interest_amount: Number(savedRepayment.interest_amount),
          installment_amount: Number(savedRepayment.installment_amount),
          amount_paid: Number(savedRepayment.amount_paid),
          remaining_amount: Number(savedRepayment.remaining_amount),
          down_payment_amount: Number(savedRepayment.down_payment_amount),
          installment_count: savedRepayment.installment_count,
          next_due_date: savedRepayment.next_due_date,
          status: savedRepayment.status,
        },
        installments: savedInstallments.map((installment) => ({
          id: installment.id,
          repayment_id: installment.repayment_id,
          installment_number: installment.installment_number,
          amount: Number(installment.amount),
          paid_amount: Number(installment.paid_amount),
          principal_amount: Number(installment.principal_amount),
          interest_amount: Number(installment.interest_amount),
          due_date: installment.due_date,
          status: installment.status,
          paid_at: installment.paid_at,
          transaction_uuid: installment.transaction_uuid,
        })),
        transaction: {
          id: savedTransaction.id,
          transaction_uuid: savedTransaction.transaction_uuid,
          payment_method: savedTransaction.payment_method,
          amount: Number(savedTransaction.amount),
          status: savedTransaction.status,
          created_at: savedTransaction.created_at,
        },
        inventory_item: {
          id: item.id,
          name: item.name,
          sku: item.sku,
          quantity: item.quantity,
        },
      };
    });
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    const order = this.orderRepo.create({
      user_id: userId,
      order_number: this.buildOrderNumber(),
      product_name: dto.product_name,
      product_id: dto.product_id || null,
      items_count: dto.items_count,
      total_amount: dto.total_amount,
      payment_method: dto.payment_method || 'wallet',
      status: OrderStatus.PROCESSING,
      delivery_address: dto.delivery_address || null,
      delivery_date: dto.delivery_date ? new Date(dto.delivery_date) : null,
    });

    const saved = await this.orderRepo.save(order);

    // Create an associated repayment/BNPL record for the order
    try {
      const repayment = this.repaymentRepo.create({
        user_id: userId,
        order_id: saved.id,
        total_amount: Number(saved.total_amount),
        amount_paid: 0,
        installment_count: 1,
        next_due_date: null,
        status: RepaymentStatus.ACTIVE,
      });

      await this.repaymentRepo.save(repayment);
    } catch (err) {
      // do not block order creation if repayment record fails to save, but log in future
    }

    return this.mapOrder(saved);
  }

  async getMyOrders(
    userId: string,
    status?: OrderStatus,
    limit: number = 20,
    offset: number = 0,
  ) {
    const take = Math.min(Math.max(limit, 1), 100);
    const skip = Math.max(offset, 0);

    const whereClause = status ? { user_id: userId, status } : { user_id: userId };

    const [orders, total] = await this.orderRepo.findAndCount({
      where: whereClause,
      order: { created_at: 'DESC' },
      take,
      skip,
    });

    return {
      data: orders.map((order) => this.mapOrder(order)),
      total,
      limit: take,
      offset: skip,
    };
  }
}
