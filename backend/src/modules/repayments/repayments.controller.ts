import { Controller, Get, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RepaymentsService } from './repayments.service';
import { PayRepaymentDto } from './dtos/pay-repayment.dto';

@Controller('repayments')
export class RepaymentsController {
  constructor(private readonly repaymentsService: RepaymentsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyRepayments(@Request() req: any) {
    const userId = req.user.id || req.user.userId;
    return this.repaymentsService.getMyRepayments(userId);
  }

  @Post(':id/pay')
  @UseGuards(JwtAuthGuard)
  async payRepayment(@Request() req: any, @Param('id') id: string, @Body() dto: PayRepaymentDto) {
    const userId = req.user.id || req.user.userId;
    const result = await this.repaymentsService.payRepayment(userId, id, dto.amount, dto.installment_id);
    return { success: true, data: result };
  }
}
