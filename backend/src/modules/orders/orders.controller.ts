import { Controller, Get, Post, Body, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OrderStatus } from '../../database/entities/order.entity';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dtos/create-order.dto';
import { CheckoutPurchaseDto } from './dtos/checkout-purchase.dto';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createOrder(@Request() req: any, @Body() dto: CreateOrderDto) {
    return {
      success: true,
      data: await this.ordersService.createOrder(req.user.id || req.user.userId, dto),
    };
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  async checkoutPurchase(@Request() req: any, @Body() dto: CheckoutPurchaseDto) {
    return {
      success: true,
      data: await this.ordersService.checkoutPurchase(req.user.id || req.user.userId, dto),
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyOrders(
    @Request() req: any,
    @Query('status') status?: OrderStatus,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;

    return this.ordersService.getMyOrders(
      req.user.id || req.user.userId,
      status,
      parsedLimit,
      parsedOffset,
    );
  }
}
