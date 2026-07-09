import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum RepaymentInstallmentStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  PAID = 'paid',
  OVERDUE = 'overdue',
  CANCELLED = 'cancelled',
}

@Entity('repayment_installments')
@Index('idx_repayment_installments_repayment_id', ['repayment_id'])
@Index('idx_repayment_installments_user_id', ['user_id'])
@Index('idx_repayment_installments_status', ['status'])
@Index('idx_repayment_installments_unique', ['repayment_id', 'installment_number'], { unique: true })
export class RepaymentInstallment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 36 })
  order_id!: string;

  @Column({ type: 'varchar', length: 36 })
  repayment_id!: string;

  @Column({ type: 'int' })
  installment_number!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  paid_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  principal_amount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  interest_amount!: number;

  @Column({ type: 'datetime' })
  due_date!: Date;

  @Column({ type: 'enum', enum: RepaymentInstallmentStatus, default: RepaymentInstallmentStatus.PENDING })
  status!: RepaymentInstallmentStatus;

  @Column({ type: 'datetime', nullable: true })
  paid_at: Date | null = null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  transaction_uuid: string | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}