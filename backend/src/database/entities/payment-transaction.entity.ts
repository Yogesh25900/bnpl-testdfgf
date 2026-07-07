import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum PaymentStatus {
  INITIATED = 'initiated',
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum PaymentMethod {
  ESEWA = 'esewa',
  KHALTI = 'khalti',
  PURCHASE = 'purchase',
  INSTALLMENT = 'installment',
  WITHDRAWAL = 'withdrawal',
}

/**
 * payment_method doubles as the only discriminator between "money moved in or
 * out of the wallet" and "the wallet financed something". The Wallet screen
 * shows the former; the Transaction History screen shows everything.
 *
 * Keep this list next to the enum so a new payment method has to make a
 * deliberate decision about which side of that line it falls on.
 */
export const WALLET_PAYMENT_METHODS: PaymentMethod[] = [
  PaymentMethod.ESEWA, // top-up
  PaymentMethod.KHALTI, // top-up
  PaymentMethod.WITHDRAWAL, // cash out
];

@Entity('payment_transactions')
@Index('idx_user_id', ['user_id'])
@Index('idx_status', ['status'])
@Index('idx_transaction_uuid', ['transaction_uuid'])
export class PaymentTransaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 100 })
  transaction_uuid!: string;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.ESEWA,
  })
  payment_method!: PaymentMethod;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.INITIATED,
  })
  status!: PaymentStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  esewa_transaction_id: string | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  refund_code: string | null = null;

  @Column({ type: 'text', nullable: true })
  error_message: string | null = null;

  @Column({ type: 'json', nullable: true })
  esewa_response: Record<string, any> | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
