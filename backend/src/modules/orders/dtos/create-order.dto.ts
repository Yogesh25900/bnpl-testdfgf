import { IsOptional, IsString, IsNumber, Min, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderDto {
  @IsString()
  product_name!: string;

  @IsOptional()
  @IsString()
  product_id?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  items_count!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  total_amount!: number;

  @IsOptional()
  @IsString()
  payment_method?: string;

  @IsOptional()
  @IsString()
  delivery_address?: string;

  @IsOptional()
  @IsString()
  delivery_date?: string;
}
