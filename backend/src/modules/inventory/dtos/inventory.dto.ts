import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { InventoryStatus } from '../../../database/entities/inventory.entity';

export class EmiPlanDto {
  @IsIn([3, 6, 9, 12])
  termMonths!: 3 | 6 | 9 | 12;

  @IsNumber()
  @Min(0)
  interestRate!: number;
}

export class CreateInventoryDto {
  @IsString()
  @Length(2, 255)
  name!: string;

  @IsString()
  @Length(2, 100)
  sku!: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsNumber()
  @Min(0)
  quantity!: number;

  @IsOptional()
  @IsIn([InventoryStatus.ACTIVE, InventoryStatus.DRAFT, InventoryStatus.OUT_OF_STOCK, InventoryStatus.ARCHIVED])
  status?: InventoryStatus;

  @IsString()
  @Length(2, 150)
  vendor!: string;

  @IsString()
  @Length(2, 120)
  category!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  image_url?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmiPlanDto)
  emiPlans?: EmiPlanDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];
}

export class UpdateInventoryDto {
  @IsOptional()
  @IsString()
  @Length(2, 255)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(2, 100)
  sku?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @IsIn([InventoryStatus.ACTIVE, InventoryStatus.DRAFT, InventoryStatus.OUT_OF_STOCK, InventoryStatus.ARCHIVED])
  status?: InventoryStatus;

  @IsOptional()
  @IsString()
  @Length(2, 150)
  vendor?: string;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  category?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  image_url?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmiPlanDto)
  emiPlans?: EmiPlanDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];
}
