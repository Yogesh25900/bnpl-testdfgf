import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { KycApplication, KycApplicationStatus, KycDocumentType } from '../../database/entities/kyc-application.entity';
import { User, UserRole, KycStatus } from '../../database/entities/user.entity';
import { SubmitKycDto } from './dtos/submit-kyc.dto';
import { ReviewKycDto } from './dtos/review-kyc.dto';
import { toDateOnlyString, toIsoString } from '../../common/utils/date.util';
import { NotificationsService } from '../notifications/notifications.service';

export type KycUploadFiles = Partial<Record<KycDocumentType, Express.Multer.File[]>>;

@Injectable()
export class KycService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(KycApplication)
    private readonly kycRepository: Repository<KycApplication>,
    private readonly notifications: NotificationsService,
  ) {}

  async getMyKyc(userId: string) {
    const user = await this.getUserOrThrow(userId);
    const latest = await this.kycRepository.findOne({ where: { user_id: userId }, order: { created_at: 'DESC' } });

    return {
      user: this.mapUserSummary(user),
      current_application: latest ? this.mapApplication(latest) : null,
    };
  }

  async submitKyc(userId: string, dto: SubmitKycDto, files: KycUploadFiles) {
    const user = await this.getUserOrThrow(userId);

    if (user.kyc_status === KycStatus.VERIFIED) {
      throw new BadRequestException('Your KYC is already verified.');
    }

    const activeSubmission = await this.kycRepository.findOne({
      where: { user_id: userId, status: KycApplicationStatus.UNDER_REVIEW },
      order: { created_at: 'DESC' },
    });

    if (activeSubmission) {
      throw new BadRequestException('A KYC submission is already under review.');
    }

    const requiredFields: Array<{ key: KycDocumentType; label: string }> = [
      { key: KycDocumentType.ID_FRONT, label: 'ID front' },
      { key: KycDocumentType.ID_BACK, label: 'ID back' },
      { key: KycDocumentType.SELFIE, label: 'selfie' },
    ];

    const missing = requiredFields.filter(({ key }) => !(files[key]?.length)).map(({ label }) => label);
    if (missing.length > 0) {
      throw new BadRequestException(`Missing required files: ${missing.join(', ')}`);
    }

    const applicationNumber = this.buildApplicationNumber();
    const documents = requiredFields.flatMap(({ key }) =>
      (files[key] || []).map((file) => ({
        id: uuidv4(),
        document_type: key,
        field_name: key,
        original_name: file.originalname,
        file_name: file.filename,
        mime_type: file.mimetype,
        size: file.size,
        storage_path: file.path.replace(/\\/g, '/'),
        uploaded_at: new Date().toISOString(),
      })),
    );

    const submission = this.kycRepository.create({
      user_id: userId,
      application_number: applicationNumber,
      full_name: dto.full_name.trim(),
      date_of_birth: new Date(dto.date_of_birth),
      address_line_1: dto.address_line_1.trim(),
      address_line_2: dto.address_line_2?.trim() || null,
      ward: dto.ward.trim(),
      district: dto.district.trim(),
      province: dto.province.trim(),
      country: 'Nepal',
      id_type: dto.id_type,
      id_number: dto.id_number.trim(),
      id_issued_at: dto.id_issued_at ? new Date(dto.id_issued_at) : null,
      id_expires_at: dto.id_expires_at ? new Date(dto.id_expires_at) : null,
      status: KycApplicationStatus.UNDER_REVIEW,
      documents,
      submitted_at: new Date(),
    });

    const saved = await this.kycRepository.save(submission);

    user.full_name = dto.full_name.trim();
    user.date_of_birth = new Date(dto.date_of_birth);
    user.address_ward = dto.ward.trim();
    user.address_district = dto.district.trim();
    user.kyc_status = KycStatus.UNDER_REVIEW;
    user.kyc_submitted_at = new Date();
    user.kyc_verified_at = null;
    user.kyc_reviewed_at = null;
    user.kyc_rejection_reason = null;
    user.onboarding_step = 'kyc_submitted';
    await this.userRepository.save(user);

    return {
      user: this.mapUserSummary(user),
      current_application: this.mapApplication(saved),
    };
  }

  async listAdminApplications(status?: KycApplicationStatus, limit = 25, offset = 0) {
    const take = Math.min(Math.max(limit, 1), 100);
    const skip = Math.max(offset, 0);
    const where = status ? { status } : {};

    const [applications, total] = await this.kycRepository.findAndCount({
      where,
      order: { created_at: 'DESC' },
      take,
      skip,
    });

    return {
      data: applications.map((application) => this.mapApplication(application)),
      total,
      limit: take,
      offset: skip,
    };
  }

  async getAdminApplication(applicationId: string) {
    const application = await this.findApplicationOrThrow(applicationId);
    const user = await this.getUserOrThrow(application.user_id);

    return {
      application: this.mapApplication(application),
      user: this.mapUserSummary(user),
    };
  }

  async reviewApplication(adminUserId: string, applicationId: string, dto: ReviewKycDto) {
    const application = await this.findApplicationOrThrow(applicationId);

    if (![KycApplicationStatus.UNDER_REVIEW, KycApplicationStatus.PENDING].includes(application.status)) {
      throw new BadRequestException('This KYC application has already been reviewed.');
    }

    const user = await this.getUserOrThrow(application.user_id);

    application.status = dto.status;
    application.reviewed_by = adminUserId;
    application.reviewed_at = new Date();
    application.rejection_reason = dto.status === KycApplicationStatus.REJECTED ? dto.rejection_reason || null : null;
    await this.kycRepository.save(application);

    user.kyc_reviewed_at = new Date();
    user.kyc_rejection_reason = application.rejection_reason;

    if (dto.status === KycApplicationStatus.VERIFIED) {
      user.kyc_status = KycStatus.VERIFIED;
      user.kyc_verified_at = new Date();
      user.onboarding_step = 'kyc_verified';
      user.trust_score = Math.min(Number(user.trust_score || 0) + 20, 100);
    } else {
      user.kyc_status = KycStatus.REJECTED;
      user.onboarding_step = 'profile_complete';
      user.kyc_resubmission_count = Number(user.kyc_resubmission_count || 0) + 1;
    }

    await this.userRepository.save(user);

    const verified = dto.status === KycApplicationStatus.VERIFIED;
    await this.notifications.create(
      user.id,
      'kyc',
      verified ? 'KYC verified' : 'KYC rejected',
      verified
        ? 'Your identity has been verified. Installment checkout is now unlocked.'
        : `Your KYC was rejected${application.rejection_reason ? `: ${application.rejection_reason}` : ''}. You can correct it and resubmit.`,
      { link: '/kyc', status: dto.status },
    );

    return {
      application: this.mapApplication(application),
      user: this.mapUserSummary(user),
    };
  }

  async getDocumentFile(applicationId: string, documentId: string) {
    const application = await this.findApplicationOrThrow(applicationId);
    const document = application.documents.find((entry) => entry.id === documentId);

    if (!document) {
      throw new NotFoundException('Document not found.');
    }

    if (!fs.existsSync(document.storage_path)) {
      throw new NotFoundException('Document file is missing.');
    }

    return {
      document,
      stream: fs.createReadStream(document.storage_path),
    };
  }

  async assertAdmin(user: { role?: string }) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Admin access required.');
    }
  }

  private async getUserOrThrow(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  private async findApplicationOrThrow(applicationId: string) {
    const application = await this.kycRepository.findOne({ where: { id: applicationId } });
    if (!application) {
      throw new NotFoundException('KYC application not found.');
    }
    return application;
  }

  private buildApplicationNumber() {
    return `KYC-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
  }

  private mapApplication(application: KycApplication) {
    return {
      id: application.id,
      application_number: application.application_number,
      user_id: application.user_id,
      full_name: application.full_name,
      date_of_birth: toDateOnlyString(application.date_of_birth),
      address_line_1: application.address_line_1,
      address_line_2: application.address_line_2,
      ward: application.ward,
      district: application.district,
      province: application.province,
      country: application.country,
      id_type: application.id_type,
      id_number: application.id_number,
      id_issued_at: toDateOnlyString(application.id_issued_at),
      id_expires_at: toDateOnlyString(application.id_expires_at),
      status: application.status,
      rejection_reason: application.rejection_reason,
      reviewed_by: application.reviewed_by,
      reviewed_at: toIsoString(application.reviewed_at),
      submitted_at: toIsoString(application.submitted_at),
      documents: (application.documents ?? []).map((document) => ({
        id: document.id,
        document_type: document.document_type,
        field_name: document.field_name,
        original_name: document.original_name,
        file_name: document.file_name,
        mime_type: document.mime_type,
        size: document.size,
        storage_path: document.storage_path,
        uploaded_at: document.uploaded_at,
      })),
    };
  }

  private mapUserSummary(user: User) {
    return {
      id: user.id,
      phone: user.phone,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      trust_score: user.trust_score,
      kyc_status: user.kyc_status,
      kyc_rejection_reason: user.kyc_rejection_reason,
      kyc_resubmission_count: user.kyc_resubmission_count,
      kyc_submitted_at: toIsoString(user.kyc_submitted_at),
      kyc_verified_at: toIsoString(user.kyc_verified_at),
      kyc_reviewed_at: toIsoString(user.kyc_reviewed_at),
      onboarding_step: user.onboarding_step,
      date_of_birth: toDateOnlyString(user.date_of_birth),
      gender: user.gender,
      address_ward: user.address_ward,
      address_district: user.address_district,
      profile_photo_url: user.profile_photo_url,
    };
  }
}