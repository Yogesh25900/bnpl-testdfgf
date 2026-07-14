import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum FeedbackCategory {
  GENERAL = 'general',
  PAYMENT = 'payment',
  ORDER = 'order',
  KYC = 'kyc',
  TECHNICAL = 'technical',
  OTHER = 'other',
}

export enum FeedbackStatus {
  NEW = 'new',
  IN_REVIEW = 'in_review',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

@Entity('feedback_submissions')
@Index('idx_feedback_user_id', ['user_id'])
@Index('idx_feedback_status', ['status'])
@Index('idx_feedback_category', ['category'])
@Index('idx_feedback_created_at', ['created_at'])
export class Feedback {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  user_id: string | null = null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  name: string | null = null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null = null;

  @Column({ type: 'varchar', length: 200 })
  subject!: string;

  @Column({ type: 'enum', enum: FeedbackCategory })
  category!: FeedbackCategory;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'enum', enum: FeedbackStatus, default: FeedbackStatus.NEW })
  status!: FeedbackStatus;

  @Column({ type: 'text', nullable: true })
  admin_reply: string | null = null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  reviewed_by: string | null = null;

  @Column({ type: 'datetime', nullable: true })
  reviewed_at: Date | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}