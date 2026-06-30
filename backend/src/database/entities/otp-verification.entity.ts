import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum OtpPurpose {
  LOGIN = 'login',
  PHONE_CHANGE = 'phone_change',
  EMAIL_VERIFY = 'email_verify',
}

@Entity('otp_verifications')
@Index('idx_phone_purpose', ['phone', 'purpose'])
@Index('idx_expires', ['expires_at'])
export class OtpVerification {
  @PrimaryGeneratedColumn('increment')
  id!: number;

  @Column({ type: 'varchar', length: 20 })
  phone!: string;

  @Column({ type: 'varchar', length: 255 })
  otp_hash!: string;

  @Column({ type: 'enum', enum: OtpPurpose })
  purpose!: OtpPurpose;

  @Column({ type: 'tinyint', default: 0 })
  attempts!: number;

  @Column({ type: 'boolean', default: false })
  is_used!: boolean;

  @Column({ type: 'datetime' })
  expires_at!: Date;

  @CreateDateColumn()
  created_at!: Date;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string | null = null;
}
