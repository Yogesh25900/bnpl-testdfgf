import { Body, Controller, Get, Ip, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/admin.guard';
import { AdminUsersService } from './admin-users.service';
import { CreateUserDto, UpdateUserDto } from './dtos/admin-users.dto';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  async list(
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 25;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    return this.adminUsersService.listUsers(search, parsedLimit, parsedOffset);
  }

  @Post()
  async create(@Body() dto: CreateUserDto, @Ip() ip: string) {
    return this.adminUsersService.createUser(dto, ip);
  }

  @Post(':id/send-otp')
  async sendOtp(@Param('id') id: string, @Ip() ip: string) {
    return this.adminUsersService.sendOtp(id, ip);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.adminUsersService.updateUser(id, dto);
  }
}
