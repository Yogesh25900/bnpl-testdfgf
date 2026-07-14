import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, Length } from 'class-validator';
import { UserRole } from '../../../database/entities/user.entity';

const EmptyToUndefined = () =>
  Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value));

export class CreateUserDto {
  @IsString()
  @Length(7, 20)
  phone!: string;

  @IsString()
  @Length(2, 255)
  full_name!: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsEmail()
  email?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsIn(Object.values(UserRole))
  role?: UserRole;

  /**
   * Send the new user a login OTP straight away. Defaults to true — an
   * admin-created account is useless until its owner can sign in.
   */
  @IsOptional()
  @IsBoolean()
  send_otp?: boolean;
}

export class UpdateUserDto {
  @IsOptional()
  @IsIn(Object.values(UserRole))
  role?: UserRole;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
