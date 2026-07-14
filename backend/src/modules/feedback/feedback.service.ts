import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Feedback, FeedbackStatus } from '../../database/entities/feedback.entity';
import { User } from '../../database/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { ListFeedbackQueryDto, SubmitFeedbackDto, UpdateFeedbackDto } from './dtos/feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(
    @InjectRepository(Feedback)
    private readonly feedbackRepository: Repository<Feedback>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async submitFeedback(userId: string | null, dto: SubmitFeedbackDto) {
    if (!userId) {
      throw new BadRequestException('Authentication is required to submit feedback');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const feedback = this.feedbackRepository.create({
      user_id: user.id,
      name: this.normalizeOptionalString(dto.name) ?? user.full_name,
      email: this.normalizeOptionalString(dto.email) ?? user.email,
      subject: dto.subject.trim(),
      category: dto.category,
      message: dto.message.trim(),
      status: FeedbackStatus.NEW,
    });

    if (!feedback.name) {
      throw new BadRequestException('Name is required');
    }
    if (!feedback.email) {
      throw new BadRequestException('Email is required');
    }

    const saved = await this.feedbackRepository.save(feedback);

    // Fire-and-forget: a notification failure must not fail the submission.
    this.notificationsService
      .notifyAdmins(
        'admin_new_feedback',
        'New Feedback / Support Message',
        `${saved.name} submitted: "${saved.subject}"`,
        { feedback_id: saved.id },
      )
      .catch(() => {});

    return this.mapFeedback(saved);
  }

  async list(query: ListFeedbackQueryDto) {
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const offset = Math.max(query.offset ?? 0, 0);

    const qb = this.feedbackRepository
      .createQueryBuilder('feedback')
      .orderBy('feedback.created_at', 'DESC')
      .skip(offset)
      .take(limit);

    if (query.status) {
      qb.andWhere('feedback.status = :status', { status: query.status });
    }

    if (query.category) {
      qb.andWhere('feedback.category = :category', { category: query.category });
    }

    if (query.search) {
      qb.andWhere(
        '(feedback.subject LIKE :search OR feedback.message LIKE :search OR feedback.name LIKE :search OR feedback.email LIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    const [feedback, total] = await qb.getManyAndCount();

    return {
      data: feedback.map((item) => this.mapFeedback(item)),
      total,
      limit,
      offset,
    };
  }

  async getById(id: string) {
    const feedback = await this.feedbackRepository.findOne({ where: { id } });
    if (!feedback) {
      throw new NotFoundException('Feedback not found');
    }
    return this.mapFeedback(feedback);
  }

  async update(id: string, dto: UpdateFeedbackDto, reviewerId: string | null) {
    const feedback = await this.feedbackRepository.findOne({ where: { id } });
    if (!feedback) {
      throw new NotFoundException('Feedback not found');
    }

    if (dto.status !== undefined) {
      feedback.status = dto.status;
    }
    if (dto.admin_reply !== undefined) {
      feedback.admin_reply = this.normalizeOptionalString(dto.admin_reply);
    }

    feedback.reviewed_by = reviewerId;
    feedback.reviewed_at = new Date();

    const saved = await this.feedbackRepository.save(feedback);

    // Notify the customer when an admin adds or updates a reply.
    if (dto.admin_reply && dto.admin_reply.trim() && saved.user_id) {
      this.notificationsService
        .create(
          saved.user_id,
          'feedback_reply',
          'Support Team Replied 💬',
          `Your submission "${saved.subject}" has received a response from our support team.`,
          { feedback_id: saved.id },
        )
        .catch(() => {});
    }

    return this.mapFeedback(saved);
  }

  async remove(id: string) {
    const feedback = await this.feedbackRepository.findOne({ where: { id } });
    if (!feedback) {
      throw new NotFoundException('Feedback not found');
    }
    await this.feedbackRepository.remove(feedback);
  }

  private mapFeedback(feedback: Feedback) {
    return {
      id: feedback.id,
      user_id: feedback.user_id,
      name: feedback.name,
      email: feedback.email,
      subject: feedback.subject,
      category: feedback.category,
      message: feedback.message,
      status: feedback.status,
      admin_reply: feedback.admin_reply,
      reviewed_by: feedback.reviewed_by,
      reviewed_at: feedback.reviewed_at,
      created_at: feedback.created_at,
      updated_at: feedback.updated_at,
    };
  }

  private normalizeOptionalString(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }
}
