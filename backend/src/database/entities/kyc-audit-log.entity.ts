import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { KycApplicationStatus } from './kyc-application.entity';

@Entity('kyc_audit_logs')
@Index('idx_kyc_audit_application_id', ['application_id'])
export class KycAuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  application_id!: string;

  // Null = system action (e.g. initial submission)
  @Column({ type: 'varchar', length: 36, nullable: true })
  performed_by: string | null = null;

  // Snapshot of the actor's name at the time of the action
  @Column({ type: 'varchar', length: 255, nullable: true })
  performer_name: string | null = null;

  @Column({ type: 'enum', enum: KycApplicationStatus, nullable: true })
  from_status: KycApplicationStatus | null = null;

  @Column({ type: 'enum', enum: KycApplicationStatus })
  to_status!: KycApplicationStatus;

  // Rejection reason / info-required message / review note
  @Column({ type: 'text', nullable: true })
  notes: string | null = null;

  @CreateDateColumn()
  created_at!: Date;
}
