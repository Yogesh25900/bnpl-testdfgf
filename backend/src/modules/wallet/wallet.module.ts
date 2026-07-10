import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from '../../database/entities/wallet.entity';
import { PaymentTransaction } from '../../database/entities/payment-transaction.entity';
import { WithdrawalRequest } from '../../database/entities/withdrawal-request.entity';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { EsewaService } from './esewa.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet, PaymentTransaction, WithdrawalRequest]),
    NotificationsModule,
  ],
  controllers: [WalletController],
  providers: [WalletService, EsewaService],
  exports: [WalletService], // Export for use in other modules
})
export class WalletModule {}
