import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryItem, InventoryStatus } from '../../database/entities/inventory.entity';
import { CreateInventoryDto, UpdateInventoryDto } from './dtos/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryItem)
    private inventoryRepository: Repository<InventoryItem>,
  ) {}

  async list(params: {
    search?: string;
    status?: InventoryStatus;
    vendor?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }) {
    const {
      search,
      status,
      vendor,
      category,
      limit = 50,
      offset = 0,
    } = params;

    const query = this.inventoryRepository.createQueryBuilder('item');

    if (search) {
      query.andWhere(
        '(item.name LIKE :search OR item.sku LIKE :search OR item.vendor LIKE :search OR item.category LIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      query.andWhere('item.status = :status', { status });
    }

    if (vendor) {
      query.andWhere('item.vendor = :vendor', { vendor });
    }

    if (category) {
      query.andWhere('item.category = :category', { category });
    }

    query.orderBy('item.updated_at', 'DESC');
    query.take(limit).skip(offset);

    const [items, total] = await query.getManyAndCount();

    return {
      data: items,
      total,
      limit,
      offset,
    };
  }

  async getById(id: string) {
    const item = await this.inventoryRepository.findOne({ where: { id } });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    return item;
  }

  async create(dto: CreateInventoryDto) {
    const existing = await this.inventoryRepository.findOne({
      where: { sku: dto.sku },
    });

    if (existing) {
      throw new BadRequestException('SKU already exists.');
    }

    const item = this.inventoryRepository.create({
      name: dto.name.trim(),
      sku: dto.sku.trim(),
      price: dto.price,
      quantity: dto.quantity,
      status: dto.status ?? InventoryStatus.DRAFT,
      vendor: dto.vendor.trim(),
      category: dto.category.trim(),
      image_url: dto.image_url?.trim() || null,
      emiPlans: dto.emiPlans ?? [],
      features: dto.features ?? [],
    });

    return this.inventoryRepository.save(item);
  }

  async update(id: string, dto: UpdateInventoryDto) {
    const item = await this.inventoryRepository.findOne({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    if (dto.sku && dto.sku !== item.sku) {
      const existing = await this.inventoryRepository.findOne({
        where: { sku: dto.sku },
      });
      if (existing) {
        throw new BadRequestException('SKU already exists.');
      }
    }

    if (dto.name !== undefined) item.name = dto.name.trim();
    if (dto.sku !== undefined) item.sku = dto.sku.trim();
    if (dto.price !== undefined) item.price = dto.price;
    if (dto.quantity !== undefined) item.quantity = dto.quantity;
    if (dto.status !== undefined) item.status = dto.status;
    if (dto.vendor !== undefined) item.vendor = dto.vendor.trim();
    if (dto.category !== undefined) item.category = dto.category.trim();
    if (dto.emiPlans !== undefined) item.emiPlans = dto.emiPlans;
    if (dto.image_url !== undefined) item.image_url = dto.image_url.trim() || null;
    if (dto.features !== undefined) item.features = dto.features;

    return this.inventoryRepository.save(item);
  }

  async remove(id: string) {
    const item = await this.inventoryRepository.findOne({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException('Inventory item not found.');
    }

    await this.inventoryRepository.remove(item);
    return { success: true };
  }
}
