import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Faq } from '../../database/entities/faq.entity';
import { FaqController, AdminFaqController } from './faq.controller';
import { FaqService } from './faq.service';

@Module({
  imports: [TypeOrmModule.forFeature([Faq])],
  controllers: [FaqController, AdminFaqController],
  providers: [FaqService],
})
export class FaqModule {}