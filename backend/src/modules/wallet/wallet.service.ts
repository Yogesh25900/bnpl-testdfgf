import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Wallet } from '../../database/entities/wallet.entity';
import {
  PaymentTransaction,
  PaymentStatus,
  PaymentMethod,
  WALLET_PAYMENT_METHODS,
} from '../../database/entities/payment-transaction.entity';

/** Which slice of a user's money movements a caller wants. */
export type TransactionScope = 'all' | 'wallet';
import { TopupInitiateResponseDto, WalletResponseDto, WithdrawalRequestDto } from './wallet.dto';
import { EsewaService } from './esewa.service';
import { WithdrawalRequest, WithdrawalStatus } from '../../database/entities/withdrawal-request.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private walletRepo: Repository<Wallet>,
    @InjectRepository(PaymentTransaction)
    private paymentTransactionRepo: Repository<PaymentTransaction>,
    @InjectRepository(WithdrawalRequest)
    private withdrawalRepo: Repository<WithdrawalRequest>,
    private esewaService: EsewaService,
    private notifications: NotificationsService,
  ) {}

  /**
   * Get or create wallet for user
   */
  async getOrCreateWallet(userId: string): Promise<Wallet> {
    let wallet = await this.walletRepo.findOne({
      where: { user_id: userId },
    });

    if (!wallet) {
      wallet = this.walletRepo.create({
        user_id: userId,
        balance: 0,
        total_topup: 0,
        total_spent: 0,
      });
      wallet = await this.walletRepo.save(wallet);
    }

    return wallet;
  }

  /**
   * Get wallet balance
   */
  async getWalletBalance(userId: string): Promise<WalletResponseDto> {
    const wallet = await this.getOrCreateWallet(userId);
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

  /**
   * Initiate top-up payment with eSewa
   */
  async initiateTopup(userId: string, amount: number): Promise<TopupInitiateResponseDto> {
    const parsedAmount = Number(amount);

    if (Number.isNaN(parsedAmount)) {
      throw new BadRequestException('Amount must be a valid number');
    }

    if (parsedAmount < 10) {
      throw new BadRequestException('Minimum top-up amount is NPR 10');
    }

    if (parsedAmount > 1000000) {
      throw new BadRequestException('Maximum top-up amount is NPR 1,000,000');
    }

    // Create transaction record
    const transaction = await this.esewaService.createTransaction(userId, parsedAmount);

    // Generate eSewa payment form data
    const { formData, paymentUrl } = this.esewaService.generatePaymentFormData(
      parsedAmount,
      transaction.transaction_uuid,
    );

    return {
      payment_url: paymentUrl,
      transaction_uuid: transaction.transaction_uuid,
      amount: parsedAmount,
      form_data: formData,
    };
  }

  /**
   * Handle eSewa payment callback - verify and update wallet
   */
  async handlePaymentCallback(transactionUuid: string, refId: string): Promise<WalletResponseDto> {
    const transaction = await this.esewaService.getTransaction(transactionUuid);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.status === PaymentStatus.SUCCESS) {
      const wallet = await this.getOrCreateWallet(transaction.user_id);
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

    try {
      // Verify payment with eSewa API
      const verificationResponse = await this.esewaService.verifyPaymentStatus(
        transactionUuid,
        Number(transaction.amount),
      );

      const verificationStatus = String(verificationResponse?.status || '').toUpperCase();

      if (verificationStatus !== 'COMPLETE' && verificationStatus !== 'SUCCESS') {
        throw new BadRequestException('eSewa payment is not complete');
      }

      // Update transaction with verification response
      await this.esewaService.updateTransactionStatus(
        transactionUuid,
        PaymentStatus.SUCCESS,
        refId,
        verificationResponse,
      );

      // Update wallet balance
      const wallet = await this.getOrCreateWallet(transaction.user_id);
      wallet.balance = Number(wallet.balance) + Number(transaction.amount);
      wallet.total_topup = Number(wallet.total_topup) + Number(transaction.amount);
      await this.walletRepo.save(wallet);

      // NotificationsService swallows its own errors, so a notification failure
      // can never roll back a payment that eSewa already took.
      await this.notifications.create(
        transaction.user_id,
        'wallet',
        'Top-up successful',
        `Rs. ${Number(transaction.amount).toLocaleString()} has been added to your wallet.`,
        { link: '/wallet', amount: Number(transaction.amount) },
      );

      return {
        id: wallet.id,
        user_id: wallet.user_id,
        balance: Number(wallet.balance),
        total_topup: Number(wallet.total_topup),
        total_spent: Number(wallet.total_spent),
        created_at: wallet.created_at,
        updated_at: wallet.updated_at,
      };
    } catch (error) {
      // Mark transaction as failed
      await this.esewaService.updateTransactionStatus(
        transactionUuid,
        PaymentStatus.FAILED,
        undefined,
        { error: error instanceof Error ? error.message : 'Verification failed' },
      );
      throw new BadRequestException('Payment verification failed');
    }
  }

  /**
   * Get wallet transaction history
   */
  /**
   * @param scope 'wallet' returns only movements of the wallet balance itself
   *              (top-ups and withdrawals). 'all' — the default, so existing
   *              callers such as the Transaction History page are unchanged —
   *              also includes purchases and installment repayments.
   */
  async getTransactionHistory(
    userId: string,
    limit: number = 20,
    offset: number = 0,
    scope: TransactionScope = 'all',
  ) {
    const where: FindOptionsWhere<PaymentTransaction> = { user_id: userId };
    if (scope === 'wallet') {
      where.payment_method = In(WALLET_PAYMENT_METHODS);
    }

    const [transactions, total] = await this.paymentTransactionRepo.findAndCount({
      where,
      order: { created_at: 'DESC' },
      take: limit,
      skip: offset,
    });

    return {
      data: transactions.map((t) => ({
        id: t.id,
        transaction_uuid: t.transaction_uuid,
        payment_method: t.payment_method,
        amount: Number(t.amount),
        status: t.status,
        esewa_transaction_id: t.esewa_transaction_id,
        created_at: t.created_at,
        updated_at: t.updated_at,
      })),
      total,
      limit,
      offset,
    };
  }

  /**
   * Deduct wallet balance (for purchases)
   */
  async deductBalance(
    userId: string,
    amount: number,
    paymentMethod: PaymentMethod = PaymentMethod.PURCHASE,
    transactionUuid: string = uuidv4(),
  ): Promise<WalletResponseDto> {
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new BadRequestException('Amount must be a positive number');
    }

    return this.walletRepo.manager.transaction(async (manager) => {
      const walletRepo = manager.getRepository(Wallet);
      const transactionRepo = manager.getRepository(PaymentTransaction);

      let wallet = await walletRepo.findOne({ where: { user_id: userId } });

      if (!wallet) {
        wallet = walletRepo.create({
          user_id: userId,
          balance: 0,
          total_topup: 0,
          total_spent: 0,
        });
      }

      if (Number(wallet.balance) < parsedAmount) {
        throw new BadRequestException('Insufficient wallet balance');
      }

      wallet.balance = Number(wallet.balance) - parsedAmount;
      wallet.total_spent = Number(wallet.total_spent) + parsedAmount;
      const savedWallet = await walletRepo.save(wallet);

      const transaction = transactionRepo.create({
        user_id: userId,
        transaction_uuid: transactionUuid,
        payment_method: paymentMethod,
        amount: -parsedAmount,
        status: PaymentStatus.SUCCESS,
      });
      await transactionRepo.save(transaction);

      return {
        id: savedWallet.id,
        user_id: savedWallet.user_id,
        balance: Number(savedWallet.balance),
        total_topup: Number(savedWallet.total_topup),
        total_spent: Number(savedWallet.total_spent),
        created_at: savedWallet.created_at,
        updated_at: savedWallet.updated_at,
      };
    });
  }

  async requestWithdrawal(userId: string, dto: WithdrawalRequestDto) {
    const amount = Number(dto.amount);
    const parsedFee = Math.ceil(amount * 0.01) + 10;
    const feeAmount = Number(parsedFee.toFixed(2));
    const netAmount = Number((amount - feeAmount).toFixed(2));

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Withdrawal amount must be a positive number');
    }

    if (amount < 100) {
      throw new BadRequestException('Minimum withdrawal amount is NPR 100');
    }

    if (netAmount <= 0) {
      throw new BadRequestException('Withdrawal amount must exceed fees');
    }

    const normalizedBankName = dto.bank_name?.trim();
    const normalizedAccountNumber = dto.bank_account_number?.trim();
    const normalizedAccountHolder = dto.bank_account_holder?.trim();
    const normalizedAccountType = dto.bank_account_type?.trim();

    if (!normalizedBankName || !normalizedAccountNumber || !normalizedAccountHolder || !normalizedAccountType) {
      throw new BadRequestException('All bank account details are required');
    }

    return this.walletRepo.manager.transaction(async (manager) => {
      const walletRepo = manager.getRepository(Wallet);
      const withdrawalRepo = manager.getRepository(WithdrawalRequest);
      const transactionRepo = manager.getRepository(PaymentTransaction);

      let wallet = await walletRepo.findOne({ where: { user_id: userId } });
      if (!wallet) {
        wallet = walletRepo.create({
          user_id: userId,
          balance: 0,
          total_topup: 0,
          total_spent: 0,
        });
      }

      const totalDebit = Number(amount);
      if (Number(wallet.balance) < totalDebit) {
        throw new BadRequestException('Insufficient wallet balance');
      }

      wallet.balance = Number(wallet.balance) - totalDebit;
      wallet.total_spent = Number(wallet.total_spent) + totalDebit;
      const savedWallet = await walletRepo.save(wallet);

      const withdrawalUuid = uuidv4();
      const transactionUuid = uuidv4();

      const withdrawal = withdrawalRepo.create({
        user_id: userId,
        wallet_id: savedWallet.id,
        withdrawal_uuid: withdrawalUuid,
        amount: totalDebit,
        fee_amount: feeAmount,
        net_amount: netAmount,
        bank_name: normalizedBankName,
        bank_account_number: normalizedAccountNumber,
        bank_account_holder: normalizedAccountHolder,
        bank_account_type: normalizedAccountType,
        status: WithdrawalStatus.PENDING,
        transaction_uuid: transactionUuid,
      });

      const savedWithdrawal = await withdrawalRepo.save(withdrawal);

      const transaction = transactionRepo.create({
        user_id: userId,
        transaction_uuid: transactionUuid,
        payment_method: PaymentMethod.WITHDRAWAL,
        amount: -totalDebit,
        status: PaymentStatus.PENDING,
      });
      const savedTransaction = await transactionRepo.save(transaction);

      await this.notifications.create(
        userId,
        'wallet',
        'Withdrawal requested',
        `Your withdrawal of Rs. ${netAmount.toLocaleString()} is being processed.`,
        { link: '/balance-withdrawal', amount: netAmount },
      );

      return {
        withdrawal: {
          id: savedWithdrawal.id,
          user_id: savedWithdrawal.user_id,
          wallet_id: savedWithdrawal.wallet_id,
          withdrawal_uuid: savedWithdrawal.withdrawal_uuid,
          transaction_uuid: savedWithdrawal.transaction_uuid,
          amount: Number(savedWithdrawal.amount),
          fee_amount: Number(savedWithdrawal.fee_amount),
          net_amount: Number(savedWithdrawal.net_amount),
          bank_name: savedWithdrawal.bank_name,
          bank_account_number: savedWithdrawal.bank_account_number,
          bank_account_holder: savedWithdrawal.bank_account_holder,
          bank_account_type: savedWithdrawal.bank_account_type,
          status: savedWithdrawal.status,
          failure_reason: savedWithdrawal.failure_reason,
          processed_at: savedWithdrawal.processed_at,
          created_at: savedWithdrawal.created_at,
          updated_at: savedWithdrawal.updated_at,
        },
        transaction: {
          id: savedTransaction.id,
          transaction_uuid: savedTransaction.transaction_uuid,
          payment_method: savedTransaction.payment_method,
          amount: Number(savedTransaction.amount),
          status: savedTransaction.status,
          created_at: savedTransaction.created_at,
        },
        wallet: {
          id: savedWallet.id,
          user_id: savedWallet.user_id,
          balance: Number(savedWallet.balance),
          total_topup: Number(savedWallet.total_topup),
          total_spent: Number(savedWallet.total_spent),
          created_at: savedWallet.created_at,
          updated_at: savedWallet.updated_at,
        },
      };
    });
  }

  async getWithdrawalHistory(userId: string, limit: number = 20, offset: number = 0) {
    const take = Math.min(Math.max(limit, 1), 100);
    const skip = Math.max(offset, 0);

    const [withdrawals, total] = await this.withdrawalRepo.findAndCount({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take,
      skip,
    });

    return {
      data: withdrawals.map((withdrawal) => ({
        id: withdrawal.id,
        user_id: withdrawal.user_id,
        wallet_id: withdrawal.wallet_id,
        withdrawal_uuid: withdrawal.withdrawal_uuid,
        transaction_uuid: withdrawal.transaction_uuid,
        amount: Number(withdrawal.amount),
        fee_amount: Number(withdrawal.fee_amount),
        net_amount: Number(withdrawal.net_amount),
        bank_name: withdrawal.bank_name,
        bank_account_number: withdrawal.bank_account_number,
        bank_account_holder: withdrawal.bank_account_holder,
        bank_account_type: withdrawal.bank_account_type,
        status: withdrawal.status,
        failure_reason: withdrawal.failure_reason,
        processed_at: withdrawal.processed_at,
        created_at: withdrawal.created_at,
        updated_at: withdrawal.updated_at,
      })),
      total,
      limit: take,
      offset: skip,
    };
  }
}
