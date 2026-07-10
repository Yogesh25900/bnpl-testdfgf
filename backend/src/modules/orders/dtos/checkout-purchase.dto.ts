import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CheckoutPurchaseDto {
  @IsString()
  product_id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsIn(['standard', 'express', 'overnight'])
  delivery_option?: 'standard' | 'express' | 'overnight';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  emi_term_months?: number;

  @IsOptional()
  @IsString()
  delivery_address?: string;
}