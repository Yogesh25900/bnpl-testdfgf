import { IsPhoneNumber, IsString, Length, IsEmail, IsOptional } from 'class-validator';

export class RequestOtpDto {
  @IsString()
  @Length(10, 20)
  phone!: string;
}

export class VerifyOtpDto {
  @IsString()
  @Length(10, 20)
  phone!: string;

  @IsString()
  @Length(6, 6)
  otp!: string;

  @IsOptional()
  @IsString()
  device_id?: string;
}

export class RegisterDto {
  @IsString()
  @Length(10, 20)
  phone!: string;

  @IsString()
  @Length(6, 6)
  otp!: string;

  @IsString()
  @Length(2, 255)
  full_name!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  device_id?: string;
}

export class LoginDto {
  @IsString()
  @Length(10, 20)
  phone!: string;

  @IsString()
  @Length(6, 6)
  otp!: string;

  @IsOptional()
  @IsString()
  device_id?: string;
}

export class EmailLoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(8, 255)
  password!: string;

  @IsOptional()
  @IsString()
  device_id?: string;
}

export class RefreshTokenDto {
  @IsString()
  refresh_token!: string;
}
