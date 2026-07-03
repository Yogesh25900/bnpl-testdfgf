import { Transform } from 'class-transformer';
import { IsDateString, IsEmail, IsIn, IsOptional, IsString, Length } from 'class-validator';

/**
 * @IsOptional() only skips validation for undefined/null — an empty string is
 * still validated, so a form that submits every field (sending '' for the ones
 * the user left blank) would fail @IsEmail/@Length. Normalise '' to undefined
 * so a blank field means "not provided" rather than "invalid".
 */
const EmptyToUndefined = () =>
  Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value));

export class UpdateMeDto {
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @Length(2, 255)
  full_name?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsEmail()
  email?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  date_of_birth?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsIn(['male', 'female', 'other'])
  gender?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @Length(1, 100)
  address_ward?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @Length(1, 100)
  address_district?: string;

  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @Length(1, 500)
  profile_photo_url?: string;
}
