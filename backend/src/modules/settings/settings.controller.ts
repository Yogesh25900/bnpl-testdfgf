import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // Public: the customer Support page reads its channel details from here.
  @Get('support')
  async getSupportSettings() {
    const data = await this.settingsService.getSupportSettings();
    return { data };
  }
}

@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAll() {
    const data = await this.settingsService.getAll();
    return { data };
  }

  @Put()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateBulk(@Body() body: Record<string, string>) {
    const data = await this.settingsService.updateBulk(body);
    return { data };
  }
}
