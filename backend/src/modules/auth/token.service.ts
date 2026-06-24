import { Injectable, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository, IsNull } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { RefreshToken } from '../../database/entities/refresh-token.entity';
import { User } from '../../database/entities/user.entity';

@Injectable()
export class TokenService {
  constructor(
    private jwtService: JwtService,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  /**
   * Generate access token
   */
  generateAccessToken(user: User): string {
    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      trust_level: user.trust_score,
    };

    return this.jwtService.sign(payload, { expiresIn: '15m' });
  }

  /**
   * Generate refresh token and store in DB
   */
  async generateRefreshToken(
    user: User,
    deviceId?: string,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<{ refresh_token: string; expires_in: number }> {
    const tokenSecret = crypto.randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(tokenSecret, 10);

    const expiresIn = 30 * 24 * 60 * 60; // 30 days in seconds
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    await this.refreshTokenRepository.save({
      user_id: user.id,
      token_hash: tokenHash,
      device_id: deviceId,
      user_agent: userAgent,
      ip_address: ipAddress,
      expires_at: expiresAt,
    });

    console.log(`[TokenService] Generated refresh token for user: ${user.id}`);

    return {
      refresh_token: tokenSecret,
      expires_in: expiresIn,
    };
  }

  /**
   * Verify and rotate refresh token
   */
  async rotateRefreshToken(
    userId: string,
    oldRefreshToken: string,
    deviceId?: string,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
    // Find all valid refresh tokens for this user
    const tokens = await this.refreshTokenRepository.find({
      where: {
        user_id: userId,
        revoked_at: IsNull(),
      },
      order: { created_at: 'DESC' },
    });

    // Verify old token against all stored tokens
    let validToken = null;
    for (const token of tokens) {
      const isValid = await bcrypt.compare(oldRefreshToken, token.token_hash);
      if (isValid) {
        validToken = token;
        break;
      }
    }

    if (!validToken) {
      throw new Error('Invalid refresh token');
    }

    // Check expiry
    if (new Date() > validToken.expires_at) {
      throw new Error('Refresh token expired');
    }

    // Revoke old token
    await this.refreshTokenRepository.update(
      { id: validToken.id },
      { revoked_at: new Date() },
    );

    // Get user (simplified, in real scenario fetch from DB)
    const tokenWithUser = await this.refreshTokenRepository.findOne({
      where: { id: validToken.id },
      relations: ['user'],
    });

    if (!tokenWithUser || !tokenWithUser.user) {
      throw new Error('User not found');
    }

    // Generate new tokens
    const accessToken = this.generateAccessToken(tokenWithUser.user);
    const refreshTokenData = await this.generateRefreshToken(
      tokenWithUser.user,
      deviceId,
      userAgent,
      ipAddress,
    );

    return {
      access_token: accessToken,
      refresh_token: refreshTokenData.refresh_token,
      expires_in: refreshTokenData.expires_in,
    };
  }

  /**
   * Revoke refresh token (logout)
   */
  async revokeRefreshToken(userId: string, refreshToken: string): Promise<boolean> {
    const tokens = await this.refreshTokenRepository.find({
      where: {
        user_id: userId,
        revoked_at: IsNull(),
      },
    });

    for (const token of tokens) {
      const isValid = await bcrypt.compare(refreshToken, token.token_hash);
      if (isValid) {
        await this.refreshTokenRepository.update(
          { id: token.id },
          { revoked_at: new Date() },
        );
        return true;
      }
    }

    return false;
  }

  /**
   * Resolve userId from refresh token
   */
  async resolveUserIdFromRefreshToken(refreshToken: string): Promise<string> {
    const tokens = await this.refreshTokenRepository.find({
      where: { revoked_at: IsNull() },
      order: { created_at: 'DESC' },
    });

    console.log(`[TokenService] Attempting to resolve refresh token. Found ${tokens.length} valid tokens in DB`);

    for (const token of tokens) {
      const isValid = await bcrypt.compare(refreshToken, token.token_hash);
      if (!isValid) {
        continue;
      }

      if (new Date() > token.expires_at) {
        throw new Error('Refresh token expired');
      }

      console.log(`[TokenService] Successfully validated refresh token for user: ${token.user_id}`);
      return token.user_id;
    }

    console.log(`[TokenService] Failed to validate refresh token. No matching token found.`);
    throw new Error('Invalid refresh token');
  }

  /**
   * Verify JWT token
   */
  verifyAccessToken(token: string): any {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Decode JWT token without verification
   */
  decodeAccessToken(token: string): any {
    return this.jwtService.decode(token);
  }
}
