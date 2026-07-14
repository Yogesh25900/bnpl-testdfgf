import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import * as crypto from 'crypto';
import { Wallet } from '../../database/entities/wallet.entity';
import { PaymentTransaction, PaymentStatus, PaymentMethod } from '../../database/entities/payment-transaction.entity';
import { EsewaFormDataDto } from './wallet.dto';

@Injectable()
export class EsewaService {
  private readonly ESEWA_MERCHANT_CODE = process.env.ESEWA_MERCHANT_CODE || 'EPAYTEST';
  private readonly ESEWA_MERCHANT_SECRET = process.env.ESEWA_MERCHANT_SECRET || '8gBm/:&EnhH.1/q';
  private readonly ESEWA_SANDBOX_URL = process.env.ESEWA_SANDBOX_URL || 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';
  private readonly ESEWA_VERIFY_URL = process.env.ESEWA_VERIFY_URL || 'https://rc-epay.esewa.com.np/api/epay/transaction/status/';
  private readonly FRONTEND_CALLBACK_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

  constructor(
    @InjectRepository(PaymentTransaction)
    private paymentTransactionRepo: Repository<PaymentTransaction>,
  ) {}

  /**
   * Generate eSewa payment form data with HMAC signature
   */
  generatePaymentFormData(
    amount: number,
    transactionUuid: string,
  ): { formData: EsewaFormDataDto; paymentUrl: string } {
    try {
      const message = `total_amount=${amount},transaction_uuid=${transactionUuid},product_code=${this.ESEWA_MERCHANT_CODE}`;
      const signature = this.generateSignature(message);

      const formData: EsewaFormDataDto = {
        amount: amount.toString(),
        tax_amount: '0',
        total_amount: amount.toString(),
        transaction_uuid: transactionUuid,
        product_code: this.ESEWA_MERCHANT_CODE,
        product_service_charge: '0',
        product_delivery_charge: '0',
        success_url: `${this.FRONTEND_CALLBACK_URL}/wallet/payment-success`,
        failure_url: `${this.FRONTEND_CALLBACK_URL}/wallet/payment-failed`,
        signed_field_names: 'total_amount,transaction_uuid,product_code',
        signature: signature,
      };

      return {
        formData,
        paymentUrl: this.ESEWA_SANDBOX_URL,
      };
    } catch (error) {
      throw new InternalServerErrorException('Failed to generate eSewa payment request');
    }
  }

  /**
   * Generate HMAC SHA256 signature for eSewa
   */
  private generateSignature(message: string): string {
    const hmac = crypto.createHmac('sha256', this.ESEWA_MERCHANT_SECRET);
    hmac.update(message);
    return hmac.digest('base64');
  }

  /**
   * Verify eSewa payment status from API
   */
  async verifyPaymentStatus(transactionUuid: string, amount: number): Promise<any> {
    try {
      const url = new URL(this.ESEWA_VERIFY_URL);
      url.searchParams.set('product_code', this.ESEWA_MERCHANT_CODE);
      url.searchParams.set('transaction_uuid', transactionUuid);
      url.searchParams.set('total_amount', String(amount));

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`eSewa verification failed with status ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('eSewa verification error:', error);
      throw new InternalServerErrorException('Failed to verify eSewa payment');
    }
  }

  /**
   * Create payment transaction record
   */
  async createTransaction(
    userId: string,
    amount: number,
    paymentMethod: PaymentMethod = PaymentMethod.ESEWA,
  ): Promise<PaymentTransaction> {
    const transactionUuid = uuid();
    
    const transaction = this.paymentTransactionRepo.create({
      user_id: userId,
      transaction_uuid: transactionUuid,
      payment_method: paymentMethod,
      amount,
      status: PaymentStatus.INITIATED,
    });

    return this.paymentTransactionRepo.save(transaction);
  }

  /**
   * Update transaction status after payment
   */
  async updateTransactionStatus(
    transactionUuid: string,
    status: PaymentStatus,
    esewaTransactionId?: string,
    esewaResponse?: Record<string, any>,
  ): Promise<PaymentTransaction> {
    const transaction = await this.paymentTransactionRepo.findOne({
      where: { transaction_uuid: transactionUuid },
    });

    if (!transaction) {
      throw new BadRequestException('Transaction not found');
    }

    transaction.status = status;
    if (esewaTransactionId) {
      transaction.esewa_transaction_id = esewaTransactionId;
    }
    if (esewaResponse) {
      transaction.esewa_response = esewaResponse;
    }

    return this.paymentTransactionRepo.save(transaction);
  }

  /**
   * Get transaction by UUID
   */
  async getTransaction(transactionUuid: string): Promise<PaymentTransaction | null> {
    return this.paymentTransactionRepo.findOne({
      where: { transaction_uuid: transactionUuid },
    });
  }
}
