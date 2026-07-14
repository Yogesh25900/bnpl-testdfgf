import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('faqs')
@Index('idx_faqs_category', ['category'])
@Index('idx_faqs_is_published', ['is_published'])
@Index('idx_faqs_sort_order', ['sort_order'])
export class Faq {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  question!: string;

  @Column({ type: 'text' })
  answer!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  category: string | null = null;

  @Column({ type: 'boolean', default: true })
  is_published!: boolean;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null = null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}