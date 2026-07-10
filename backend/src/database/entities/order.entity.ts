import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum OrderStatus {
  PROCESSING = 'processing',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity('orders')
@Index('idx_orders_user_id', ['user_id'])
@Index('idx_orders_status', ['status'])
@Index('idx_orders_order_number', ['order_number'], { unique: true })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  user_id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  order_number!: string;

  @Column({ type: 'varchar', length: 255 })
  product_name!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  product_id: string | null = null;

  @Column({ type: 'int', default: 1 })
  items_count!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_amount!: number;

  @Column({ type: 'varchar', length: 50, default: 'emi' })
  payment_method!: string;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PROCESSING,
  })
  status!: OrderStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  delivery_address: string | null = null;

  @Column({ type: 'datetime', nullable: true })
  delivery_date: Date | null = null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
