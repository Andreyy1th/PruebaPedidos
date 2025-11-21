import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { Product } from '../product/entities/product.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,

    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,

    @InjectRepository(ProductVariant)
    private readonly variantRepo: Repository<ProductVariant>,
  ) {}

  async create(dto: CreateOrderDto): Promise<Order> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('La orden debe tener al menos un item.');
    }

    // 1. Crear entidad Order
    const order = this.orderRepo.create({
      code: dto.code,
      customerIdNumber: dto.customerIdNumber,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      customerEmail: dto.customerEmail,

      orderType: dto.orderType,
      branch: dto.branch,
      address: dto.address,
      pickupDatetime: dto.pickupDatetime,

      paymentMethod: dto.paymentMethod,
      subtotal: 0,
      total: 0,
      status: 'Pendiente',
    });

    await this.orderRepo.save(order);

    // Acumuladores
    let subtotal = 0;
    const itemsEntities: OrderItem[] = [];

    for (const itemDto of dto.items) {
      const product = await this.productRepo.findOne({
        where: { id: itemDto.productId, isActive: true },
      });

      if (!product) {
        throw new BadRequestException(
          `Producto ${itemDto.productId} no existe o está inactivo.`,
        );
      }

      let unitPrice: number;
      let variant: ProductVariant | null = null;

      if (itemDto.variantId) {
        variant = await this.variantRepo.findOne({
          where: { id: itemDto.variantId, isActive: true },
        });

        if (!variant) {
          throw new BadRequestException(
            `La variante ${itemDto.variantId} no existe o está inactiva.`,
          );
        }

        // --- CONTROL DE STOCK EN VARIANTE ---
        if (variant.stock != null && variant.stock < itemDto.quantity) {
          throw new BadRequestException(
            `No hay stock suficiente de "${product.name} - ${variant.label}". ` +
              `Disponible: ${variant.stock}, solicitado: ${itemDto.quantity}`,
          );
        }
        unitPrice = variant.price;
      } else {
        if (product.price == null) {
          throw new BadRequestException(
            `El producto "${product.name}" no tiene un precio configurado.`,
          );
        }
        unitPrice = product.price;
      }

      const lineTotal = unitPrice * itemDto.quantity;

      // ==== Crear la entidad a mano, sin .create(...) ====
      const orderItem = new OrderItem();
      orderItem.order = order;
      orderItem.product = product;
      orderItem.productId = product.id;

      orderItem.variant = variant ?? null;
      // si tu columna variantId es nullable, déjala como `variant ? variant.id : null`
      // y marca la columna como nullable en la entidad
      orderItem.variantId = variant ? variant.id : null;

      orderItem.quantity = itemDto.quantity;
      orderItem.unitPrice = unitPrice;
      orderItem.lineTotal = lineTotal;

      itemsEntities.push(orderItem);
      subtotal += lineTotal;
      // ==== REDUCIR STOCK Y APAGAR VARIANTE SI LLEGA A 0 ====
      if (variant && variant.stock != null) {
        variant.stock -= itemDto.quantity;

        if (variant.stock <= 0) {
          variant.stock = 0;
          variant.isActive = false; // ya no se debe ofrecer
        }

        await this.variantRepo.save(variant);
      }
    }

    // 3. Guardar items
    await this.orderItemRepo.save(itemsEntities);

    // 4. Actualizar totales
    order.subtotal = subtotal;
    order.total = subtotal;
    return this.orderRepo.save(order);
  }
}
