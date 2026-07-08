import { IsNumber, IsString, Length, Min } from 'class-validator';

export class TopupRequestDto {
  @IsNumber()
  @Min(10)
  amount!: number;
}

export class WithdrawalRequestDto {
  @IsNumber()
  @Min(100)
  amount!: number;

  @IsString()
  @Length(2, 150)
  bank_name!: string;

  @IsString()
  @Length(4, 100)
  bank_account_number!: string;

  @IsString()
  @Length(2, 150)
  bank_account_holder!: string;

  @IsString()
  @Length(2, 50)
  bank_account_type!: string;
}

export class WalletResponseDto {
  id!: string;
  user_id!: string;
  balance!: number;
  total_topup!: number;
  total_spent!: number;
  created_at!: Date;
  updated_at!: Date;
}

export class PaymentTransactionDto {
  id!: string;
  user_id!: string;
  transaction_uuid!: string;
  payment_method!: string;
  amount!: number;
  status!: string;
  esewa_transaction_id?: string;
  created_at!: Date;
  updated_at!: Date;
}

export class WithdrawalHistoryDto {
  id!: string;
  user_id!: string;
  wallet_id!: string;
  withdrawal_uuid!: string;
  transaction_uuid!: string | null;
  amount!: number;
  fee_amount!: number;
  net_amount!: number;
  bank_name!: string;
  bank_account_number!: string;
  bank_account_holder!: string;
  bank_account_type!: string;
  status!: string;
  failure_reason!: string | null;
  processed_at!: Date | null;
  created_at!: Date;
  updated_at!: Date;
}

export class EsewaFormDataDto {
  amount!: string;
  tax_amount!: string;
  total_amount!: string;
  transaction_uuid!: string;
  product_code!: string;
  product_service_charge!: string;
  product_delivery_charge!: string;
  success_url!: string;
  failure_url!: string;
  signed_field_names!: string;
  signature!: string;
}

export class TopupInitiateResponseDto {
  payment_url!: string;
  transaction_uuid!: string;
  amount!: number;
  form_data!: EsewaFormDataDto;
}

export class EsewaVerifyDto {
  transaction_uuid!: string;
  status!: string;
  oid?: string;
  amount?: string;
  refId?: string;
}
