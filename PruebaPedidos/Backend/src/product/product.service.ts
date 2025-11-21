import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private repo: Repository<Product>) {}

  findAll(): Promise<Product[]> {
    return this.repo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
      relations: ['variants'],
    });
  }

  // más adelante: crear, actualizar, desactivar, etc.
}
