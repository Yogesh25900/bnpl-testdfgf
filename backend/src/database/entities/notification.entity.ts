import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('notifications')
@Index('idx_notif_user_id', ['user_id'])
@Index('idx_notif_is_read', ['is_read'])
@Index('idx_notif_created', ['created_at'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 60 })
  type!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text' })
  body!: string;

  @Column({ type: 'boolean', default: false })
  is_read!: boolean;

  @Column({ type: 'json', nullable: true })
  data: Record<string, any> | null = null;

  @CreateDateColumn()
  created_at!: Date;
}
