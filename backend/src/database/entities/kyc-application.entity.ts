import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum KycApplicationStatus {
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  // Reviewer asked the applicant for more information before deciding.
  INFO_REQUIRED = 'info_required',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

export enum KycDocumentType {
  ID_FRONT = 'id_front',
  ID_BACK = 'id_back',
  SELFIE = 'selfie',
}

export enum KycIdType {
  CITIZENSHIP = 'citizenship',
  PASSPORT = 'passport',
  DRIVING_LICENSE = 'driving_license',
  NATIONAL_ID = 'national_id',
}

@Entity('kyc_applications')
@Index('idx_kyc_applications_user_id', ['user_id'])
@Index('idx_kyc_applications_status', ['status'])
export class KycApplication {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  application_number!: string;

  @Column({ type: 'varchar', length: 255 })
  full_name!: string;

  @Column({ type: 'date' })
  date_of_birth!: Date;

  @Column({ type: 'varchar', length: 255 })
  address_line_1!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address_line_2: string | null = null;

  @Column({ type: 'varchar', length: 100 })
  ward!: string;

  @Column({ type: 'varchar', length: 100 })
  district!: string;

  @Column({ type: 'varchar', length: 100 })
  province!: string;

  @Column({ type: 'varchar', length: 100, default: 'Nepal' })
  country!: string;

  @Column({ type: 'enum', enum: KycIdType })
  id_type!: KycIdType;

  @Column({ type: 'varchar', length: 100 })
  id_number!: string;

  @Column({ type: 'date', nullable: true })
  id_issued_at: Date | null = null;

  @Column({ type: 'date', nullable: true })
  id_expires_at: Date | null = null;

  @Column({ type: 'enum', enum: KycApplicationStatus, default: KycApplicationStatus.PENDING })
  status!: KycApplicationStatus;

  @Column({ type: 'json' })
  documents!: Array<{
    id: string;
    document_type: KycDocumentType;
    field_name: string;
    original_name: string;
    file_name: string;
    mime_type: string;
    size: number;
    storage_path: string;
    uploaded_at: string;
  }>;

  @Column({ type: 'text', nullable: true })
  rejection_reason: string | null = null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  reviewed_by: string | null = null;

  @Column({ type: 'datetime', nullable: true })
  reviewed_at: Date | null = null;

  @Column({ type: 'datetime', nullable: true })
  submitted_at: Date | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}