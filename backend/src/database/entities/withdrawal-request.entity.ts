import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum WithdrawalStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('withdrawal_requests')
@Index('idx_withdrawal_user_id', ['user_id'])
@Index('idx_withdrawal_status', ['status'])
@Index('idx_withdrawal_uuid', ['withdrawal_uuid'], { unique: true })
export class WithdrawalRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 36 })
  wallet_id!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  withdrawal_uuid!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  fee_amount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  net_amount!: number;

  // Bank details are optional: withdrawals settled back to an eSewa wallet
  // carry no bank account, so these stay null for those rows.
  @Column({ type: 'varchar', length: 150, nullable: true })
  bank_name: string | null = null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  bank_account_number: string | null = null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  bank_account_holder: string | null = null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  bank_account_type: string | null = null;

  @Column({ type: 'enum', enum: WithdrawalStatus, default: WithdrawalStatus.PENDING })
  status!: WithdrawalStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  transaction_uuid: string | null = null;

  @Column({ type: 'datetime', nullable: true })
  processed_at: Date | null = null;

  @Column({ type: 'text', nullable: true })
  failure_reason: string | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}