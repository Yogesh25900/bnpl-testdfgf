import { IsIn, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { KycApplicationStatus } from '../../../database/entities/kyc-application.entity';

export class ReviewKycDto {
  @IsIn([KycApplicationStatus.VERIFIED, KycApplicationStatus.REJECTED])
  status!: KycApplicationStatus.VERIFIED | KycApplicationStatus.REJECTED;

  @ValidateIf((dto) => dto.status === KycApplicationStatus.REJECTED)
  @IsString()
  @Length(10, 1000)
  rejection_reason?: string;

  @IsOptional()
  @IsString()
  @Length(2, 255)
  review_note?: string;
}