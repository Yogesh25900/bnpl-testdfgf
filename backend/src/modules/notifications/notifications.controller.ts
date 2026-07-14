import { Controller, Delete, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly svc: NotificationsService) {}

  @Get()
  async list(@Req() req: any, @Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.svc.list(
      req.user.id,
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
  }

  @Get('unread-count')
  async unreadCount(@Req() req: any) {
    const count = await this.svc.getUnreadCount(req.user.id);
    return { count };
  }

  // Must appear before :id/read so "read-all" is not swallowed as an id
  @Patch('read-all')
  async markAllRead(@Req() req: any) {
    await this.svc.markAllRead(req.user.id);
    return { success: true };
  }

  @Patch(':id/read')
  async markRead(@Req() req: any, @Param('id') id: string) {
    await this.svc.markRead(id, req.user.id);
    return { success: true };
  }

  @Delete('all')
  async removeAll(@Req() req: any) {
    await this.svc.removeAll(req.user.id);
    return { success: true };
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    await this.svc.remove(id, req.user.id);
    return { success: true };
  }
}
