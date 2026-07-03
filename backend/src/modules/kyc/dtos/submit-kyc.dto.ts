import { IsDateString, IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { KycIdType } from '../../../database/entities/kyc-application.entity';

export class SubmitKycDto {
  @IsString()
  @Length(2, 255)
  full_name!: string;

  @IsDateString()
  date_of_birth!: string;

  @IsString()
  @Length(5, 255)
  address_line_1!: string;

  @IsOptional()
  @IsString()
  @Length(0, 255)
  address_line_2?: string;

  @IsString()
  @Length(1, 100)
  ward!: string;

  @IsString()
  @Length(1, 100)
  district!: string;

  @IsString()
  @Length(1, 100)
  province!: string;

  @IsEnum(KycIdType)
  id_type!: KycIdType;

  @IsString()
  @Length(2, 100)
  id_number!: string;

  @IsOptional()
  @IsDateString()
  id_issued_at?: string;

  @IsOptional()
  @IsDateString()
  id_expires_at?: string;
}