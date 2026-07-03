import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UsersService } from './users.service';
import { UpdateMeDto } from './dtos/users.dto';
import { Request } from 'express';

const AVATAR_DIR = join(process.cwd(), 'uploads', 'avatars');
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const currentUserId = (req: Request): string =>
  (req.user as any)?.id || (req.user as any)?.userId;

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req: Request) {
    return this.usersService.getMe(currentUserId(req));
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  async updateMe(@Req() req: Request, @Body() dto: UpdateMeDto) {
    return this.usersService.updateMe(currentUserId(req), dto);
  }

  /**
   * Upload a new avatar. Persists profile_photo_url as part of the same call so
   * the photo can never be left orphaned on disk by a failed follow-up save.
   * Each user's files go in their own folder so one upload cannot overwrite
   * another user's avatar.
   */
  @Post('me/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: (req, _file, cb) => {
          const dir = join(AVATAR_DIR, currentUserId(req as Request));
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) =>
          cb(null, `photo-${Date.now()}${extname(file.originalname).toLowerCase()}`),
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB, matching the form's copy
      fileFilter: (_req, file, cb) =>
        ALLOWED_IMAGE_TYPES.includes(file.mimetype)
          ? cb(null, true)
          : cb(new BadRequestException('Only JPEG, PNG or WebP images are allowed'), false),
    }),
  )
  async uploadAvatar(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No photo was uploaded');
    }

    const userId = currentUserId(req);
    const url = `/uploads/avatars/${userId}/${file.filename}`;

    return this.usersService.updateMe(userId, { profile_photo_url: url } as UpdateMeDto);
  }
}
