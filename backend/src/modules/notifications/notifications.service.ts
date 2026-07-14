import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../../database/entities/notification.entity';
import { User, UserRole } from '../../database/entities/user.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  // ── Create ────────────────────────────────────────────────────────────────

  async create(
    userId: string,
    type: string,
    title: string,
    body: string,
    data?: Record<string, any> | null,
  ): Promise<void> {
    try {
      await this.notifRepo.save(
        this.notifRepo.create({ user_id: userId, type, title, body, data: data ?? null }),
      );
    } catch {
      // never throw — notifications must not break calling flows
    }
  }

  async notifyAdmins(
    type: string,
    title: string,
    body: string,
    data?: Record<string, any> | null,
  ): Promise<void> {
    try {
      const admins = await this.userRepo.find({
        where: { role: UserRole.ADMIN, is_active: true },
      });
      await Promise.all(admins.map((a) => this.create(a.id, type, title, body, data)));
    } catch {
      // silent
    }
  }

  // ── Read ──────────────────────────────────────────────────────────────────

  async list(userId: string, limit = 50, offset = 0) {
    const take = Math.min(Math.max(limit, 1), 100);
    const skip = Math.max(offset, 0);

    const [data, total] = await this.notifRepo.findAndCount({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take,
      skip,
    });

    const unread_count = await this.notifRepo.count({
      where: { user_id: userId, is_read: false },
    });

    return { data: data.map((n) => this.map(n)), total, unread_count, limit: take, offset: skip };
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notifRepo.count({ where: { user_id: userId, is_read: false } });
  }

  // ── Update ────────────────────────────────────────────────────────────────

  async markRead(id: string, userId: string): Promise<void> {
    await this.notifRepo.update({ id, user_id: userId }, { is_read: true });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.notifRepo.update({ user_id: userId, is_read: false }, { is_read: true });
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  async remove(id: string, userId: string): Promise<void> {
    await this.notifRepo.delete({ id, user_id: userId });
  }

  async removeAll(userId: string): Promise<void> {
    await this.notifRepo.delete({ user_id: userId });
  }

  private map(n: Notification) {
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      is_read: n.is_read,
      data: n.data,
      created_at: n.created_at,
    };
  }
}
