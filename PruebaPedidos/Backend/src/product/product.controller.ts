import { Controller, Get } from '@nestjs/common';
import { ProductsService } from './product.service';
import { Product } from './entities/product.entity';

@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Get()
  getAll(): Promise<Product[]> {
    return this.service.findAll();
  }
}
