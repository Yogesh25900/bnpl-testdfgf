import { Controller, Post, Body, Req, Res, HttpCode, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RequestOtpDto, VerifyOtpDto, RegisterDto, LoginDto, EmailLoginDto, RefreshTokenDto } from './dtos/auth.dto';
import { Request, Response } from 'express';
import { TokenService } from './token.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private tokenService: TokenService,
  ) {}

  /**
   * Request OTP for login
   */
  @Post('otp/request')
  @HttpCode(200)
  async requestOtp(
    @Body() requestOtpDto: RequestOtpDto,
    @Req() req: Request,
  ) {
    const ipAddress = this.getIpAddress(req);
    const result = await this.authService.requestOtp(requestOtpDto, ipAddress);
    return {
      raw : result,
      success: result.success,
      data: { message: result.message },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Login with OTP
   */
  @Post('otp/verify')
  @HttpCode(200)
  async loginWithOtp(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = this.getIpAddress(req);

    const { access_token, refresh_token, user } = await this.authService.loginWithOtp(
      loginDto,
      userAgent,
      ipAddress,
    );

    // Set refresh token in HttpOnly cookie
    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    return {
      success: true,
      data: {
        access_token,
        refresh_token,
        user,
      },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Register new user
   */
  @Post('register')
  @HttpCode(201)
  async register(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = this.getIpAddress(req);

    const { access_token, refresh_token, user } = await this.authService.register(
      registerDto,
      userAgent,
      ipAddress,
    );

    // Set refresh token in HttpOnly cookie
    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    return {
      success: true,
      data: {
        access_token,
        refresh_token,
        user,
      },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Login with email and password (secondary flow)
   */
  @Post('email/login')
  @HttpCode(200)
  async loginWithEmail(
    @Body() emailLoginDto: EmailLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = this.getIpAddress(req);

    const { access_token, refresh_token, user } = await this.authService.loginWithEmail(
      emailLoginDto,
      userAgent,
      ipAddress,
    );

    // Set refresh token in HttpOnly cookie
    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    return {
      success: true,
      data: {
        access_token,
        refresh_token,
        user,
      },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Refresh access token
   */
  @Post('refresh')
  @HttpCode(200)
  async refreshAccessToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Get user ID from JWT token (should be passed in header or extracted from context)
    // For now, we'll use a decorator or extract from request
    const userAgent = req.headers['user-agent'];
    const ipAddress = this.getIpAddress(req);

    console.log(`[AuthController] Refresh token request received. Token length: ${refreshTokenDto.refresh_token?.length || 0}`);

    const userId = await this.tokenService.resolveUserIdFromRefreshToken(
      refreshTokenDto.refresh_token,
    );

    const { access_token, refresh_token } = await this.tokenService.rotateRefreshToken(
      userId,
      refreshTokenDto.refresh_token,
      undefined,
      userAgent,
      ipAddress,
    );

    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    return {
      success: true,
      data: {
        access_token,
        refresh_token,
      },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Logout
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async logout(
    @Body() body: { refresh_token: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Extract user ID from JWT (via decorator in real implementation)
    const userId = (req.user as any)?.id || (req.user as any)?.userId || 'user-id-placeholder';

    await this.authService.logout(userId, body.refresh_token);

    // Clear cookie
    res.clearCookie('refresh_token');

    return {
      success: true,
      data: { message: 'Logged out successfully' },
      meta: { timestamp: new Date().toISOString() },
      error: null,
    };
  }

  /**
   * Extract IP address from request
   */
  private getIpAddress(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.socket.remoteAddress ||
      'unknown'
    );
  }
}
