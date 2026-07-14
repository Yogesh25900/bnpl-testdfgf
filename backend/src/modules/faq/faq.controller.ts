import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { DevJwtAuthGuard } from '../../common/guards/dev-jwt-auth.guard';
import { DevAdminGuard } from '../../common/guards/dev-admin.guard';
import { FaqService } from './faq.service';
import { CreateFaqDto, ListFaqQueryDto, UpdateFaqDto } from './dtos/faq.dto';

@Controller('faqs')
export class FaqController {
  constructor(private readonly faqService: FaqService) {}

  @Get()
  async list(@Query() query: ListFaqQueryDto) {
    return this.faqService.listPublic(query);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.faqService.getPublicFaqById(id);
  }
}

@Controller('admin/faqs')
export class AdminFaqController {
  constructor(private readonly faqService: FaqService) {}

  @Get()
  // In development we allow listing without auth to simplify local testing.
  @UseGuards(DevJwtAuthGuard, DevAdminGuard)
  async list(@Query() query: ListFaqQueryDto) {
    return this.faqService.listAdmin(query);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async create(@Req() req: any, @Body() dto: CreateFaqDto) {
    return this.faqService.create(dto, req.user?.id ?? null);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateFaqDto) {
    return this.faqService.update(id, dto, req.user?.id ?? null);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async remove(@Param('id') id: string) {
    await this.faqService.remove(id);
    return { success: true };
  }
}