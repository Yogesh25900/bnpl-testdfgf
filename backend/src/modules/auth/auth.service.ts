import { Injectable, BadRequestException, ConflictException, Inject } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../../database/entities/user.entity';
import { OtpVerification, OtpPurpose } from '../../database/entities/otp-verification.entity';
import { OtpService } from './otp.service';
import { TokenService } from './token.service';
import { SmtpService } from '../smtp/smtp.service';
import { RequestOtpDto, VerifyOtpDto, RegisterDto, LoginDto, EmailLoginDto } from './dtos/auth.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(OtpVerification)
    private otpRepository: Repository<OtpVerification>,
    private otpService: OtpService,
    private tokenService: TokenService,
    private smtpService: SmtpService,
  ) {}

  /**
   * Request OTP for login
   */
  async requestOtp(
    requestOtpDto: RequestOtpDto,
    ipAddress?: string,
  ): Promise<{ success: boolean; message: string }> {
    const normalizedPhone = this.normalizePhone(requestOtpDto.phone);

    // Check if user exists (for future reference)
    const userExists = await this.userRepository.findOne({
      where: { phone: normalizedPhone },
    });

    await this.otpService.generateAndSendOtp(normalizedPhone, OtpPurpose.LOGIN, ipAddress);

    return {
      success: true,
      message: 'OTP sent to your phone. It expires in 5 minutes.',
    };
  }

  /**
   * Login with OTP
   */
  async loginWithOtp(
    loginDto: LoginDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    user: Partial<User>;
  }> {
    const normalizedPhone = this.normalizePhone(loginDto.phone);

    // Verify OTP
    await this.otpService.verifyOtp(normalizedPhone, loginDto.otp, OtpPurpose.LOGIN);

    // Find or create user
    let user = await this.userRepository.findOne({
      where: { phone: normalizedPhone },
    });

    if (!user) {
      // First-time user, create account
      user = await this.userRepository.save({
        id: uuidv4(),
        phone: normalizedPhone,
        phone_verified_at: new Date(),
        role: UserRole.CUSTOMER,
        trust_score: 10, // Phone verified = +10 trust
        device_fingerprint: loginDto.device_id,
        onboarding_step: 'phone_verified',
      });
    } else {
      // Update last login device
      if (loginDto.device_id) {
        user.device_fingerprint = loginDto.device_id;
      }
      await this.userRepository.save(user);
    }

    // Generate tokens
    const accessToken = this.tokenService.generateAccessToken(user);
    const refreshTokenData = await this.tokenService.generateRefreshToken(
      user,
      loginDto.device_id,
      userAgent,
      ipAddress,
    );

    return {
      access_token: accessToken,
      refresh_token: refreshTokenData.refresh_token,
      user: {
        id: user.id,
        phone: user.phone,
        full_name: user.full_name,
        role: user.role,
        trust_score: user.trust_score,
        kyc_status: user.kyc_status,
        onboarding_step: user.onboarding_step,
      },
    };
  }

  /**
   * Register new user with OTP
   */
  async register(
    registerDto: RegisterDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    user: Partial<User>;
  }> {
    const normalizedPhone = this.normalizePhone(registerDto.phone);

    // Verify OTP
    await this.otpService.verifyOtp(normalizedPhone, registerDto.otp, OtpPurpose.LOGIN);

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { phone: normalizedPhone },
    });

    if (existingUser && existingUser.full_name) {
      throw new ConflictException('User with this phone number already exists.');
    }

    if (registerDto.email) {
      const emailExists = await this.userRepository.findOne({
        where: { email: registerDto.email },
      });
      if (emailExists) {
        throw new ConflictException('Email already registered.');
      }
    }

    const user = existingUser
      ? await this.userRepository.save({
          ...existingUser,
          phone_verified_at: existingUser.phone_verified_at || new Date(),
          email: registerDto.email || existingUser.email || null,
          full_name: registerDto.full_name,
          device_fingerprint: registerDto.device_id || existingUser.device_fingerprint,
          onboarding_step: existingUser.onboarding_step || 'phone_verified',
        })
      : await this.userRepository.save({
          id: uuidv4(),
          phone: normalizedPhone,
          phone_verified_at: new Date(),
          email: registerDto.email || null,
          full_name: registerDto.full_name,
          role: UserRole.CUSTOMER,
          trust_score: 10, // Phone verified = +10 trust
          device_fingerprint: registerDto.device_id,
          onboarding_step: 'phone_verified',
        });

    // Send welcome email
    if (registerDto.email) {
      try {
        await this.smtpService.sendWelcomeEmail(registerDto.email, registerDto.full_name);
      } catch (error) {
        console.error('Failed to send welcome email:', error);
      }
    }

    // Generate tokens
    const accessToken = this.tokenService.generateAccessToken(user);
    const refreshTokenData = await this.tokenService.generateRefreshToken(
      user,
      registerDto.device_id,
      userAgent,
      ipAddress,
    );

    return {
      access_token: accessToken,
      refresh_token: refreshTokenData.refresh_token,
      user: {
        id: user.id,
        phone: user.phone,
        full_name: user.full_name,
        role: user.role,
        trust_score: user.trust_score,
        kyc_status: user.kyc_status,
        onboarding_step: user.onboarding_step,
      },
    };
  }

  /**
   * Login with email and password (secondary flow)
   */
  async loginWithEmail(
    emailLoginDto: EmailLoginDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    user: Partial<User>;
  }> {
    const user = await this.userRepository.findOne({
      where: { email: emailLoginDto.email },
    });

    if (!user || !user.password_hash) {
      throw new BadRequestException('Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(emailLoginDto.password, user.password_hash);
    if (!isPasswordValid) {
      throw new BadRequestException('Invalid email or password.');
    }

    if (!user.is_active) {
      throw new BadRequestException('Your account is disabled.');
    }

    // Generate tokens
    const accessToken = this.tokenService.generateAccessToken(user);
    const refreshTokenData = await this.tokenService.generateRefreshToken(
      user,
      emailLoginDto.device_id,
      userAgent,
      ipAddress,
    );

    return {
      access_token: accessToken,
      refresh_token: refreshTokenData.refresh_token,
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        trust_score: user.trust_score,
        kyc_status: user.kyc_status,
      },
    };
  }

  /**
   * Logout
   */
  async logout(userId: string, refreshToken: string): Promise<boolean> {
    return await this.tokenService.revokeRefreshToken(userId, refreshToken);
  }

  /**
   * Normalize phone number to +977XXXXXXXXXX format
   */
  private normalizePhone(phone: string): string {
    let normalized = phone.replace(/\D/g, '');

    if (normalized.startsWith('977')) {
      normalized = normalized.substring(3);
    } else if (normalized.startsWith('01')) {
      normalized = normalized.substring(1);
    } else if (normalized.startsWith('1')) {
      normalized = normalized.substring(1);
    }

    if (normalized.length === 10 && (normalized.startsWith('98') || normalized.startsWith('97'))) {
      return `+977${normalized}`;
    }

    throw new BadRequestException('Invalid Nepali phone number format.');
  }
}
