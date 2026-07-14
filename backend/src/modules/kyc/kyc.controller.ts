import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { KycDocumentType, KycApplicationStatus } from '../../database/entities/kyc-application.entity';
import { SubmitKycDto } from './dtos/submit-kyc.dto';
import { ReviewKycDto } from './dtos/review-kyc.dto';
import { KycService } from './kyc.service';

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOCUMENT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

@Controller('users/me/kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getMyKyc(@Req() req: Request) {
    const userId = (req.user as any)?.id || (req.user as any)?.userId;
    return this.kycService.getMyKyc(userId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: KycDocumentType.ID_FRONT, maxCount: 1 },
        { name: KycDocumentType.ID_BACK, maxCount: 1 },
        { name: KycDocumentType.SELFIE, maxCount: 1 },
      ],
      {
        storage: diskStorage({
          destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
            const userId = (req.user as any)?.id || (req.user as any)?.userId || 'anonymous';
            const uploadDir = path.join(process.cwd(), 'uploads', 'kyc', userId, `${Date.now()}`);
            if (!fs.existsSync(uploadDir)) {
              fs.mkdirSync(uploadDir, { recursive: true });
            }
            cb(null, uploadDir);
          },
          filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
            const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
            cb(null, `${file.fieldname}-${Date.now()}-${safeName}`);
          },
        }),
        limits: { fileSize: 8 * 1024 * 1024, files: 3 },
        fileFilter: (req: Request, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
          const allowed = file.fieldname === KycDocumentType.SELFIE ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_DOCUMENT_MIME_TYPES;

          if (!allowed.includes(file.mimetype)) {
            cb(new Error('Unsupported file type.'), false);
            return;
          }

          cb(null, true);
        },
      },
    ),
  )
  async submitKyc(
    @Req() req: Request,
    @Body() dto: SubmitKycDto,
    @UploadedFiles() files: {
      id_front?: Express.Multer.File[];
      id_back?: Express.Multer.File[];
      selfie?: Express.Multer.File[];
    },
  ) {
    const userId = (req.user as any)?.id || (req.user as any)?.userId;
    return this.kycService.submitKyc(userId, dto, files);
  }
}

@Controller('admin/kyc')
export class AdminKycController {
  constructor(private readonly kycService: KycService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async listApplications(@Req() req: Request) {
    await this.kycService.assertAdmin(req.user as any);
    return this.kycService.listAdminApplications();
  }

  @Get(':applicationId')
  @UseGuards(JwtAuthGuard)
  async getApplication(@Req() req: Request, @Param('applicationId') applicationId: string) {
    await this.kycService.assertAdmin(req.user as any);
    return this.kycService.getAdminApplication(applicationId);
  }

  @Get(':applicationId/documents/:documentId')
  @UseGuards(JwtAuthGuard)
  async getDocument(
    @Req() req: Request,
    @Param('applicationId') applicationId: string,
    @Param('documentId') documentId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.kycService.assertAdmin(req.user as any);
    const result = await this.kycService.getDocumentFile(applicationId, documentId);

    res.setHeader('Content-Type', result.document.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${result.document.file_name}"`);

    return new StreamableFile(result.stream as any);
  }

  @Post(':applicationId/review')
  @UseGuards(JwtAuthGuard)
  async reviewApplication(
    @Req() req: Request,
    @Param('applicationId') applicationId: string,
    @Body() dto: ReviewKycDto,
  ) {
    await this.kycService.assertAdmin(req.user as any);
    const adminUserId = (req.user as any)?.id || (req.user as any)?.userId;
    return this.kycService.reviewApplication(adminUserId, applicationId, dto);
  }
}