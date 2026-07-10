import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryItem } from '../../database/entities/inventory.entity';
import { Order } from '../../database/entities/order.entity';
import { Repayment } from '../../database/entities/repayment.entity';
import { Wallet } from '../../database/entities/wallet.entity';
import { PaymentTransaction } from '../../database/entities/payment-transaction.entity';
import { User } from '../../database/entities/user.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Repayment, InventoryItem, Wallet, PaymentTransaction, User])],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
