import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { OtpService } from './otp.service';
import { TokenService } from './token.service';
import { User } from '../../database/entities/user.entity';
import { OtpVerification } from '../../database/entities/otp-verification.entity';
import { RefreshToken } from '../../database/entities/refresh-token.entity';
import { RedisModule } from '../redis/redis.module';
import { SmtpModule } from '../smtp/smtp.module';
import { JwtStrategy } from '../../common/strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, OtpVerification, RefreshToken]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || 'dev-secret-key-change-in-prod',
        signOptions: { expiresIn: '15m', algorithm: 'HS256' },
      }),
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    RedisModule,
    SmtpModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, TokenService, JwtStrategy],
  exports: [AuthService, TokenService, OtpService],
})
export class AuthModule {}
