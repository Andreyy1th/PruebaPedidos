import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './product/entities/product.entity';
import { Order } from './order/entities/order.entity';
import { OrderItem } from './order/entities/order-item.entity';
import { ProductModule } from './product/product.module';
import { OrdersModule } from './order/order.module';
import { ProductVariant } from './product/entities/product-variant.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: '1234',
      database: 'restaurante_error2',
      entities: [Product, Order, OrderItem, ProductVariant],
      synchronize: true,
    }),
    ProductModule,
    OrdersModule,
  ],
})
export class AppModule {}
