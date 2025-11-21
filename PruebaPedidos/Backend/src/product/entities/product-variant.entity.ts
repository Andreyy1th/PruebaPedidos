import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Product } from './product.entity';
import { OrderItem } from '../../order/entities/order-item.entity';

@Entity('product_variants')
export class ProductVariant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  label: string; // "Sola", "Combo", "Pequeño", "Grande", "Con té", etc.

  @Column({ type: 'int' })
  price: number; // precio final de ESTA variante

  @Column({ type: 'int', nullable: true })
  stock: number | null;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ name: 'product_id' })
  productId: number;

  @OneToMany(() => OrderItem, (item) => item.variant)
  orderItems: OrderItem[];
}
