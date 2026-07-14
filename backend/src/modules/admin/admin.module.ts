import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../../database/entities/order.entity';
import { User } from '../../database/entities/user.entity';
import { KycApplication } from '../../database/entities/kyc-application.entity';
import { InventoryItem } from '../../database/entities/inventory.entity';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';

@Module({
  // AuthModule provides OtpService, so an admin-created user can be sent a
  // login OTP through exactly the same path as a self-registering one.
  imports: [
    TypeOrmModule.forFeature([Order, User, KycApplication, InventoryItem]),
    AuthModule,
    NotificationsModule,
  ],
  controllers: [AdminOrdersController, AdminUsersController],
  providers: [AdminOrdersService, AdminUsersService],
})
export class AdminModule {}
