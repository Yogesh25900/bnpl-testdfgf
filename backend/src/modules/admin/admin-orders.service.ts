import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Order, OrderStatus } from '../../database/entities/order.entity';
import { User } from '../../database/entities/user.entity';
import { InventoryItem } from '../../database/entities/inventory.entity';
import { NotificationsService } from '../notifications/notifications.service';

/** Customer-facing copy for each order transition. */
const ORDER_STATUS_COPY: Record<string, { title: string; body: (product: string) => string }> = {
  processing: {
    title: 'Order confirmed',
    body: (p) => `We have confirmed your order for ${p}.`,
  },
  in_transit: {
    title: 'Order shipped',
    body: (p) => `${p} is on its way to you.`,
  },
  delivered: {
    title: 'Order delivered',
    body: (p) => `${p} has been delivered. Enjoy!`,
  },
  cancelled: {
    title: 'Order cancelled',
    body: (p) => `Your order for ${p} has been cancelled.`,
  },
};

@Injectable()
export class AdminOrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(InventoryItem)
    private readonly inventoryRepo: Repository<InventoryItem>,
    private readonly notifications: NotificationsService,
  ) {}

  async listOrders(status?: OrderStatus, search?: string, limit = 25, offset = 0) {
    const take = Math.min(Math.max(limit, 1), 200);
    const skip = Math.max(offset, 0);

    const qb = this.orderRepo.createQueryBuilder('o');

    if (status) {
      qb.andWhere('o.status = :status', { status });
    }

    if (search) {
      const s = `%${search}%`;
      qb.andWhere('(o.order_number LIKE :s OR o.product_name LIKE :s OR o.user_id LIKE :s)', { s });
    }

    qb.orderBy('o.created_at', 'DESC').take(take).skip(skip);

    const [data, total] = await qb.getManyAndCount();

    // Orders store only user_id, but the admin table shows who placed each
    // order — resolve the customers in one query rather than N.
    const userIds = Array.from(new Set(data.map((d) => d.user_id).filter(Boolean)));
    const users = userIds.length
      ? await this.userRepo.find({ where: { id: In(userIds) } })
      : [];
    const usersById = new Map(users.map((u) => [u.id, u]));

    // Same for the product: the table shows a real product image, and the
    // category/vendor/sku let the client fall back to its placeholder art when
    // an item has no uploaded image yet.
    const productIds = Array.from(new Set(data.map((d) => d.product_id).filter(Boolean))) as string[];
    const products = productIds.length
      ? await this.inventoryRepo.find({ where: { id: In(productIds) } })
      : [];
    const productsById = new Map(products.map((p) => [p.id, p]));

    return {
      data: data.map((d) => {
        const customer = usersById.get(d.user_id);
        const product = d.product_id ? productsById.get(d.product_id) : undefined;
        return {
          id: d.id,
          order_number: d.order_number,
          product_name: d.product_name,
          product_id: d.product_id,
          product_image_url: product?.image_url ?? null,
          product_category: product?.category ?? null,
          product_vendor: product?.vendor ?? null,
          product_sku: product?.sku ?? null,
          user_id: d.user_id,
          customer_name: customer?.full_name ?? null,
          customer_phone: customer?.phone ?? null,
          customer_photo_url: customer?.profile_photo_url ?? null,
          total_amount: d.total_amount,
          status: d.status,
          items_count: d.items_count,
          payment_method: d.payment_method,
          delivery_address: d.delivery_address,
          created_at: d.created_at,
        };
      }),
      total,
      limit: take,
      offset: skip,
    };
  }

  async updateOrderStatus(adminUserId: string, orderId: string, status: OrderStatus) {
    const order = await this.orderRepo.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const previous = order.status;
    order.status = status;
    const saved = await this.orderRepo.save(order);

    // Tell the customer their order moved. Skip no-op updates so re-saving the
    // same status does not spam them.
    if (previous !== status) {
      await this.notifications.create(
        saved.user_id,
        'order',
        ORDER_STATUS_COPY[status]?.title ?? 'Order updated',
        ORDER_STATUS_COPY[status]?.body(saved.product_name) ??
          `Your order ${saved.order_number} is now ${status}.`,
        { link: '/my-orders', order_id: saved.id, status },
      );
    }

    return {
      data: {
        id: saved.id,
        order_number: saved.order_number,
        status: saved.status,
        updated_at: saved.updated_at,
      },
    };
  }
}
