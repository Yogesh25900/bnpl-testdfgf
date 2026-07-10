import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum InventoryStatus {
  ACTIVE = 'active',
  DRAFT = 'draft',
  OUT_OF_STOCK = 'out_of_stock',
  ARCHIVED = 'archived',
}

@Entity('inventory_items')
@Index('idx_inventory_sku', ['sku'], { unique: true })
@Index('idx_inventory_status', ['status'])
@Index('idx_inventory_category', ['category'])
export class InventoryItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  sku!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price!: number;

  @Column({ type: 'int', default: 0 })
  quantity!: number;

  @Column({ type: 'enum', enum: InventoryStatus, default: InventoryStatus.DRAFT })
  status!: InventoryStatus;

  @Column({ type: 'varchar', length: 150 })
  vendor!: string;

  @Column({ type: 'varchar', length: 120 })
  category!: string;

  // Relative path under /uploads, or an absolute URL. Null falls back to the
  // category-based placeholder image on the client.
  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  image_url: string | null = null;

  @Column({ name: 'emi_plans', type: 'json', nullable: true })
  emiPlans: Array<{ termMonths: 3 | 6 | 9 | 12; interestRate: number }> | null = null;

  @Column({ type: 'json', nullable: true })
  features: string[] | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
