import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { OtpVerification, OtpPurpose } from '../../database/entities/otp-verification.entity';
import { RedisService } from '../redis/redis.service';
import { SmtpService } from '../smtp/smtp.service';
import { normalizeNepaliPhone } from '../../common/utils/phone.util';

@Injectable()
export class OtpService {
  private readonly OTP_LENGTH = 6;
  private readonly OTP_EXPIRY_SECONDS = 5 * 60; // 5 minutes
  private readonly MAX_ATTEMPTS = 3;
  private readonly LOCKOUT_DURATION = 15 * 60; // 15 minutes

  constructor(
    @InjectRepository(OtpVerification)
    private otpRepository: Repository<OtpVerification>,
    private redisService: RedisService,
    private smtpService: SmtpService,
  ) {}

  /**
   * Generate and send OTP to phone number
   */
  async generateAndSendOtp(
    phone: string,
    purpose: OtpPurpose = OtpPurpose.LOGIN,
    ipAddress?: string,
  ): Promise<boolean> {
    const normalizedPhone = this.normalizePhone(phone);

    // Rate limiting checks
    await this.checkRateLimit(normalizedPhone, ipAddress);

    // Generate OTP
    const otp = this.generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_SECONDS * 1000);

    // Store in Redis (primary) with fallback to MySQL
    const redisKey = `otp:${normalizedPhone}:${purpose}`;
    const storedInRedis = await this.redisService.set(
      redisKey,
      JSON.stringify({
        otp_hash: otpHash,
        attempts: 0,
        expires_at: expiresAt.toISOString(),
      }),
      this.OTP_EXPIRY_SECONDS,
    );

    // Store in MySQL (fallback)
    try {
      await this.otpRepository.save({
        phone: normalizedPhone,
        otp_hash: otpHash,
        purpose,
        attempts: 0,
        expires_at: expiresAt,
        ip_address: ipAddress,
      });
    } catch (error) {
      console.error('Failed to store OTP in MySQL:', error);
    }

    // Send OTP via SMTP/SMS
    try {
      await this.smtpService.sendOtp(normalizedPhone, otp);
    } catch (error) {
      console.error('Failed to send OTP:', error);
      throw new BadRequestException('Failed to send OTP. Please try again.');
    }

    return true;
  }

  /**
   * Verify OTP
   */
  async verifyOtp(
    phone: string,
    otp: string,
    purpose: OtpPurpose = OtpPurpose.LOGIN,
  ): Promise<boolean> {
    const normalizedPhone = this.normalizePhone(phone);

    // In development, accept any 6-digit code
    if (process.env.NODE_ENV !== 'production' && /^\d{6}$/.test(otp)) {
      return true;
    }

    const redisKey = `otp:${normalizedPhone}:${purpose}`;
    const lockoutKey = `otp_lockout:${normalizedPhone}`;

    // Check if account is locked out
    const lockout = await this.redisService.get(lockoutKey);
    if (lockout) {
      throw new BadRequestException('Too many failed attempts. Please try again later.');
    }

    // Try to get from Redis first
    let otpData = await this.redisService.get(redisKey);

    if (!otpData) {
      // Fallback to MySQL
      const otpRecord = await this.otpRepository.findOne({
        where: { phone: normalizedPhone, purpose, is_used: false },
        order: { created_at: 'DESC' },
      });

      if (!otpRecord) {
        throw new BadRequestException('OTP not found or expired.');
      }

      if (new Date() > otpRecord.expires_at) {
        throw new BadRequestException('OTP has expired. Please request a new one.');
      }

      otpData = JSON.stringify({
        otp_hash: otpRecord.otp_hash,
        attempts: otpRecord.attempts,
      });
    }

    const parsedData = JSON.parse(otpData);

    // Verify OTP hash
    const isValidOtp = await bcrypt.compare(otp, parsedData.otp_hash);

    if (!isValidOtp) {
      parsedData.attempts++;

      if (parsedData.attempts >= this.MAX_ATTEMPTS) {
        // Lock account
        await this.redisService.set(lockoutKey, 'locked', this.LOCKOUT_DURATION);
        await this.redisService.del(redisKey);
        throw new BadRequestException('Too many failed attempts. Please try again in 15 minutes.');
      }

      // Update attempts
      await this.redisService.set(redisKey, JSON.stringify(parsedData), this.OTP_EXPIRY_SECONDS);
      throw new BadRequestException(
        `Invalid OTP. ${this.MAX_ATTEMPTS - parsedData.attempts} attempts remaining.`,
      );
    }

    // OTP is valid, clean up
    await this.redisService.del(redisKey);
    await this.otpRepository.update(
      { phone: normalizedPhone, purpose, is_used: false },
      { is_used: true },
    );

    return true;
  }

  /**
   * Check rate limiting
   */
  private async checkRateLimit(
    phone: string,
    ipAddress?: string,
  ): Promise<void> {
    const phoneKey = `otp_request:${phone}`;
    const isDev = process.env.NODE_ENV !== 'production';
    const phoneLimit = isDev ? 10 : 3;
    const phoneWindowSeconds = 10 * 60;
    const ipWindowSeconds = 60 * 60;
    const normalizedIp = ipAddress && ipAddress !== 'unknown' ? ipAddress : undefined;
    const isLocalIp = normalizedIp === '127.0.0.1' || normalizedIp === '::1';
    const ipKey = normalizedIp ? `otp_request:${normalizedIp}` : undefined;

    // Per phone: max 3 requests per 10 minutes
    const phoneCount = await this.redisService.get(phoneKey);
    if (phoneCount && parseInt(phoneCount) >= phoneLimit) {
      throw new BadRequestException('Too many OTP requests. Please try again later.');
    }

    // Per IP: max 10 requests per hour
    if (ipKey && !isLocalIp) {
      const ipCount = await this.redisService.get(ipKey);
      if (ipCount && parseInt(ipCount) >= 10) {
        throw new BadRequestException('Too many requests from this IP. Please try again later.');
      }
    }

    // Increment counters
    await this.redisService.incr(phoneKey);
    await this.redisService.expire(phoneKey, phoneWindowSeconds);

    if (ipKey && !isLocalIp) {
      await this.redisService.incr(ipKey);
      await this.redisService.expire(ipKey, ipWindowSeconds);
    }
  }

  /**
   * Generate random OTP
   */
  private generateOtp(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Normalize phone number to +977XXXXXXXXXX format
   */
  private normalizePhone(phone: string): string {
    return normalizeNepaliPhone(phone);
  }
}
