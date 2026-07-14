import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repayment } from '../../database/entities/repayment.entity';
import { RepaymentInstallment } from '../../database/entities/repayment-installment.entity';
import { RepaymentsService } from './repayments.service';
import { RepaymentsController } from './repayments.controller';
import { WalletModule } from '../wallet/wallet.module';
import { Order } from '../../database/entities/order.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Repayment, RepaymentInstallment, Order]), forwardRef(() => WalletModule)],
  providers: [RepaymentsService],
  controllers: [RepaymentsController],
  exports: [RepaymentsService],
})
export class RepaymentsModule {}
