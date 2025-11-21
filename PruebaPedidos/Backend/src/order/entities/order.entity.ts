import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderItem } from './order-item.entity';

@Entity({ name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'code', type: 'varchar', length: 20, unique: true })
  code: string;

  @Column({
    name: 'customer_id_number',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerIdNumber: string | null;

  @Column({ name: 'customer_name', type: 'varchar', length: 150 })
  customerName: string;

  @Column({ name: 'customer_phone', type: 'varchar', length: 30 })
  customerPhone: string;

  @Column({
    name: 'customer_email',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  customerEmail: string | null;

  @Column({ name: 'order_type', type: 'varchar', length: 50 })
  orderType: string;

  @Column({ name: 'branch', type: 'varchar', length: 150 })
  branch: string;

  @Column({ name: 'address', type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @Column({ name: 'pickup_datetime', type: 'datetime', nullable: true })
  pickupDatetime: Date | null;

  @Column({ name: 'payment_method', type: 'varchar', length: 50 })
  paymentMethod: string;

  @Column({ name: 'subtotal', type: 'int' })
  subtotal: number;

  @Column({ name: 'total', type: 'int' })
  total: number;

  @Column({ name: 'status', type: 'varchar', length: 30, default: 'PENDIENTE' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];
}
