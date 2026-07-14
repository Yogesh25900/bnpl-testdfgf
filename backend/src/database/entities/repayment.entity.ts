import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum RepaymentStatus {
  ACTIVE = 'active',
  DUE = 'due',
  OVERDUE = 'overdue',
  PAID = 'paid',
  DEFAULTED = 'defaulted',
  CANCELLED = 'cancelled',
}

@Entity('repayments')
@Index('idx_repayments_user_id', ['user_id'])
@Index('idx_repayments_order_id', ['order_id'])
export class Repayment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 36 })
  order_id!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  principal_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  interest_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  installment_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  amount_paid!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  remaining_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  down_payment_amount!: number;

  @Column({ type: 'int', default: 1 })
  installment_count!: number;

  @Column({ type: 'datetime', nullable: true })
  next_due_date: Date | null = null;

  @Column({ type: 'enum', enum: RepaymentStatus, default: RepaymentStatus.ACTIVE })
  status!: RepaymentStatus;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
