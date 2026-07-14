import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { UpdateMeDto } from './dtos/users.dto';
import { toDateOnlyString, toIsoString } from '../../common/utils/date.util';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getMe(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.mapUser(user);
  }

  async updateMe(userId: string, dto: UpdateMeDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (dto.email && dto.email !== user.email) {
      const emailExists = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (emailExists) {
        throw new BadRequestException('Email already registered.');
      }
    }

    if (dto.full_name !== undefined) {
      user.full_name = this.normalizeString(dto.full_name);
    }

    if (dto.email !== undefined) {
      user.email = this.normalizeString(dto.email);
    }

    if (dto.date_of_birth !== undefined) {
      user.date_of_birth = dto.date_of_birth ? new Date(dto.date_of_birth) : null;
    }

    if (dto.gender !== undefined) {
      user.gender = this.normalizeString(dto.gender);
    }

    if (dto.address_ward !== undefined) {
      user.address_ward = this.normalizeString(dto.address_ward);
    }

    if (dto.address_district !== undefined) {
      user.address_district = this.normalizeString(dto.address_district);
    }

    if (dto.profile_photo_url !== undefined) {
      user.profile_photo_url = this.normalizeString(dto.profile_photo_url);
    }

    const saved = await this.userRepository.save(user);
    return this.mapUser(saved);
  }

  private normalizeString(value?: string): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  private mapUser(user: User) {
    return {
      id: user.id,
      phone: user.phone,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      trust_score: user.trust_score,
      kyc_status: user.kyc_status,
      onboarding_step: user.onboarding_step,
      date_of_birth: toDateOnlyString(user.date_of_birth),
      gender: user.gender,
      address_ward: user.address_ward,
      address_district: user.address_district,
      profile_photo_url: user.profile_photo_url,
      kyc_submitted_at: toIsoString(user.kyc_submitted_at),
      kyc_verified_at: toIsoString(user.kyc_verified_at),
      kyc_reviewed_at: toIsoString(user.kyc_reviewed_at),
    };
  }
}
