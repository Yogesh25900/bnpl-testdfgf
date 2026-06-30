import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';

@Entity('refresh_tokens')
@Index('idx_user_id', ['user_id'])
@Index('idx_expires', ['expires_at'])
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255, unique: true })
  token_hash!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  device_id: string | null = null;

  @Column({ type: 'text', nullable: true })
  user_agent: string | null = null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string | null = null;

  @Column({ type: 'datetime' })
  expires_at!: Date;

  @Column({ type: 'datetime', nullable: true })
  revoked_at: Date | null = null;

  @CreateDateColumn()
  created_at!: Date;
}
