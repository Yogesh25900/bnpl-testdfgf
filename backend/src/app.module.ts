import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { VendorsModule } from './modules/vendors/vendors.module';
import { TrustModule } from './modules/trust/trust.module';
import { AdminModule } from './modules/admin/admin.module';
import { RedisModule } from './modules/redis/redis.module';
import { KycModule } from './modules/kyc/kyc.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { OrdersModule } from './modules/orders/orders.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FaqModule } from './modules/faq/faq.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { SettingsModule } from './modules/settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sajilo_kishta',
      entities: [__dirname + '/database/entities/*.entity{.ts,.js}'],
      migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
      // Schema is owned by migrations, never by the app. `synchronize` silently
      // rewrites live tables at boot (it previously tried to drop an in-use enum
      // value and to NOT NULL a column holding real NULLs). Use `npm run
      // migration:run` to apply schema changes.
      synchronize: false,
      // Database query logging is intentionally disabled to keep runtime output
      // clean and avoid leaking SQL noise during local development.
      logging: false,
    }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || 'dev-secret-key-change-in-prod',
        signOptions: { expiresIn: '15m', algorithm: 'HS256' },
      }),
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    RedisModule,
    KycModule,
    AuthModule,
    UsersModule,
    VendorsModule,
    TrustModule,
    AdminModule,
    WalletModule,
    InventoryModule,
    OrdersModule,
    NotificationsModule,
    FaqModule,
    FeedbackModule,
    SettingsModule,
    // Repayments module for BNPL tracking
    require('./modules/repayments/repayments.module').RepaymentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
