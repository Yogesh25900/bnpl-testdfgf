import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { DevJwtAuthGuard } from '../../common/guards/dev-jwt-auth.guard';
import { DevAdminGuard } from '../../common/guards/dev-admin.guard';
import { FeedbackService } from './feedback.service';
import { ListFeedbackQueryDto, SubmitFeedbackDto, UpdateFeedbackDto } from './dtos/feedback.dto';

@Controller('feedback')
@UseGuards(JwtAuthGuard)
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  async submit(@Req() req: any, @Body() dto: SubmitFeedbackDto) {
    return this.feedbackService.submitFeedback(req.user?.id ?? null, dto);
  }
}

@Controller('admin/feedback')
export class AdminFeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get()
  // Allow listing feedback in development without authentication for local testing.
  @UseGuards(DevJwtAuthGuard, DevAdminGuard)
  async list(@Query() query: ListFeedbackQueryDto) {
    return this.feedbackService.list(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getById(@Param('id') id: string) {
    return this.feedbackService.getById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateFeedbackDto) {
    return this.feedbackService.update(id, dto, req.user?.id ?? null);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async remove(@Param('id') id: string) {
    await this.feedbackService.remove(id);
    return { success: true };
  }
}