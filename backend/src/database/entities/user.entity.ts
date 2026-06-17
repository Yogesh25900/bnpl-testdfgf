import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum UserRole {
  CUSTOMER = 'customer',
  VENDOR = 'vendor',
  ADMIN = 'admin',
}

export enum KycStatus {
  PENDING = 'pending',
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

@Entity('users')
@Index('idx_phone', ['phone'])
@Index('idx_kyc_status', ['kyc_status'])
@Index('idx_trust_score', ['trust_score'])
@Index('idx_fraud_flagged', ['is_fraud_flagged'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  phone!: string;

  @Column({ type: 'datetime', nullable: true })
  phone_verified_at: Date | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  email: string | null = null;

  @Column({ type: 'datetime', nullable: true })
  email_verified_at: Date | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password_hash: string | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  full_name: string | null = null;

  @Column({ type: 'date', nullable: true })
  date_of_birth: Date | null = null;

  @Column({ type: 'enum', enum: ['male', 'female', 'other'], nullable: true })
  gender: string | null = null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  address_ward: string | null = null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  address_district: string | null = null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profile_photo_url: string | null = null;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CUSTOMER })
  role!: UserRole;

  @Column({ type: 'smallint', default: 0 })
  trust_score!: number;

  @Column({
    type: 'enum',
    enum: KycStatus,
    default: KycStatus.PENDING,
  })
  kyc_status!: KycStatus;

  @Column({ type: 'text', nullable: true })
  kyc_rejection_reason: string | null = null;

  @Column({ type: 'tinyint', default: 0 })
  kyc_resubmission_count!: number;

  @Column({ type: 'json', nullable: true })
  kyc_documents: Array<{
    file_name: string;
    mime_type: string;
    size: number;
    path: string;
    uploaded_at: string;
  }> | null = null;

  @Column({ type: 'datetime', nullable: true })
  kyc_submitted_at: Date | null = null;

  @Column({ type: 'datetime', nullable: true })
  kyc_verified_at: Date | null = null;

  @Column({ type: 'datetime', nullable: true })
  kyc_reviewed_at: Date | null = null;

  @Column({
    type: 'enum',
    enum: ['phone_verified', 'profile_complete', 'kyc_submitted', 'kyc_verified'],
    nullable: true,
  })
  onboarding_step: string | null = null;

  @Column({ type: 'json', nullable: true })
  previous_phones: string[] | null = null;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'boolean', default: false })
  is_fraud_flagged!: boolean;

  @Column({ type: 'text', nullable: true })
  fraud_flag_reason: string | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  device_fingerprint: string | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @DeleteDateColumn()
  deleted_at: Date | null = null;
}
