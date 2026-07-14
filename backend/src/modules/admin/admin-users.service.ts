import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { User, UserRole } from '../../database/entities/user.entity';
import { OtpService } from '../auth/otp.service';
import { OtpPurpose } from '../../database/entities/otp-verification.entity';
import { normalizeNepaliPhone } from '../../common/utils/phone.util';
import { CreateUserDto } from './dtos/admin-users.dto';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly otpService: OtpService,
  ) {}

  /**
   * Create a user on an admin's behalf and (by default) send them a login OTP.
   *
   * The phone is normalized with the same helper the OTP flow uses, so the code
   * we send is keyed to exactly the string stored on the user.
   */
  async createUser(dto: CreateUserDto, ipAddress?: string) {
    const phone = normalizeNepaliPhone(dto.phone);

    const existing = await this.userRepo.findOne({ where: { phone } });
    if (existing) {
      throw new ConflictException('A user with this phone number already exists.');
    }

    if (dto.email) {
      const emailTaken = await this.userRepo.findOne({ where: { email: dto.email } });
      if (emailTaken) {
        throw new ConflictException('Email already registered.');
      }
    }

    const user = await this.userRepo.save(
      this.userRepo.create({
        id: uuidv4(),
        phone,
        full_name: dto.full_name.trim(),
        email: dto.email ?? null,
        role: dto.role ?? UserRole.CUSTOMER,
        is_active: true,
        // The admin did not verify this phone — the owner does that by using
        // the OTP below. Trust score stays at 0 and onboarding_step stays null
        // (the enum's first state, 'phone_verified', is not true yet).
        trust_score: 0,
        onboarding_step: null,
      }),
    );

    const shouldSendOtp = dto.send_otp !== false;
    let otpSent = false;

    if (shouldSendOtp) {
      try {
        await this.otpService.generateAndSendOtp(phone, OtpPurpose.LOGIN, ipAddress);
        otpSent = true;
      } catch {
        // The account exists and is usable; the admin can resend the code. Do
        // not fail the whole creation just because delivery hiccuped.
        otpSent = false;
      }
    }

    return {
      data: {
        id: user.id,
        phone: user.phone,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        kyc_status: user.kyc_status,
        trust_score: user.trust_score,
        is_active: user.is_active,
        profile_photo_url: user.profile_photo_url,
        created_at: user.created_at,
      },
      otp_sent: otpSent,
    };
  }

  /** Re-send a login OTP to an existing user. */
  async sendOtp(userId: string, ipAddress?: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    await this.otpService.generateAndSendOtp(user.phone, OtpPurpose.LOGIN, ipAddress);
    return { data: { phone: user.phone }, otp_sent: true };
  }

  async listUsers(search?: string, limit = 25, offset = 0) {
    const take = Math.min(Math.max(limit, 1), 200);
    const skip = Math.max(offset, 0);

    const qb = this.userRepo.createQueryBuilder('u');

    if (search) {
      const s = `%${search}%`;
      qb.andWhere('(u.full_name LIKE :s OR u.phone LIKE :s OR u.email LIKE :s)', { s });
    }

    qb.orderBy('u.created_at', 'DESC').take(take).skip(skip);

    const [data, total] = await qb.getManyAndCount();

    return {
      data: data.map((u) => ({
        id: u.id,
        phone: u.phone,
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        kyc_status: u.kyc_status,
        trust_score: u.trust_score,
        is_active: u.is_active,
        profile_photo_url: u.profile_photo_url,
        created_at: u.created_at,
      })),
      total,
      limit: take,
      offset: skip,
    };
  }

  async updateUser(userId: string, payload: Partial<Pick<User, 'role' | 'is_active'>>) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (payload.role) user.role = payload.role as any;
    if (typeof payload.is_active === 'boolean') user.is_active = payload.is_active;

    const saved = await this.userRepo.save(user);

    return {
      data: {
        id: saved.id,
        role: saved.role,
        is_active: saved.is_active,
      },
    };
  }
}
