import { Controller, Get, Query, UseGuards, Post, Param, Body } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { AdminOrdersService } from './admin-orders.service';
import { OrderStatus } from '../../database/entities/order.entity';

@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly adminOrdersService: AdminOrdersService) {}

  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async list(
    @Query('status') status?: OrderStatus,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 25;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;

    return this.adminOrdersService.listOrders(status, search, parsedLimit, parsedOffset);
  }

  @Post(':orderId/status')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateStatus(@Param('orderId') orderId: string, @Body() body: { status: OrderStatus }) {
    return this.adminOrdersService.updateOrderStatus('system', orderId, body.status);
  }
}
