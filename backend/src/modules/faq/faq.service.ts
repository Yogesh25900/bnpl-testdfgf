import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Faq } from '../../database/entities/faq.entity';
import { CreateFaqDto, ListFaqQueryDto, UpdateFaqDto } from './dtos/faq.dto';

@Injectable()
export class FaqService {
  constructor(
    @InjectRepository(Faq)
    private readonly faqRepository: Repository<Faq>,
  ) {}

  async listPublic(query: ListFaqQueryDto) {
    return this.list(query, true);
  }

  async listAdmin(query: ListFaqQueryDto) {
    return this.list(query, false);
  }

  async getPublicFaqById(id: string) {
    const faq = await this.faqRepository.findOne({ where: { id, is_published: true } });
    if (!faq) {
      throw new NotFoundException('FAQ not found');
    }
    return this.mapFaq(faq);
  }

  async create(dto: CreateFaqDto, userId: string | null) {
    const faq = this.faqRepository.create({
      question: dto.question.trim(),
      answer: dto.answer.trim(),
      category: this.normalizeOptionalString(dto.category),
      is_published: dto.is_published ?? true,
      sort_order: dto.sort_order ?? 0,
      created_by: userId,
      updated_by: userId,
    });

    const saved = await this.faqRepository.save(faq);
    return this.mapFaq(saved);
  }

  async update(id: string, dto: UpdateFaqDto, userId: string | null) {
    const faq = await this.faqRepository.findOne({ where: { id } });
    if (!faq) {
      throw new NotFoundException('FAQ not found');
    }

    if (dto.question !== undefined) {
      faq.question = dto.question.trim();
    }
    if (dto.answer !== undefined) {
      faq.answer = dto.answer.trim();
    }
    if (dto.category !== undefined) {
      faq.category = this.normalizeOptionalString(dto.category);
    }
    if (dto.is_published !== undefined) {
      faq.is_published = dto.is_published;
    }
    if (dto.sort_order !== undefined) {
      faq.sort_order = dto.sort_order;
    }

    faq.updated_by = userId;

    const saved = await this.faqRepository.save(faq);
    return this.mapFaq(saved);
  }

  async remove(id: string) {
    const faq = await this.faqRepository.findOne({ where: { id } });
    if (!faq) {
      throw new NotFoundException('FAQ not found');
    }
    await this.faqRepository.remove(faq);
  }

  private async list(query: ListFaqQueryDto, onlyPublished: boolean) {
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const offset = Math.max(query.offset ?? 0, 0);

    const qb = this.faqRepository
      .createQueryBuilder('faq')
      .orderBy('faq.sort_order', 'ASC')
      .addOrderBy('faq.created_at', 'DESC')
      .skip(offset)
      .take(limit);

    if (onlyPublished) {
      qb.andWhere('faq.is_published = :isPublished', { isPublished: true });
    }

    if (query.category) {
      qb.andWhere('faq.category = :category', { category: query.category.trim() });
    }

    if (query.search) {
      qb.andWhere('(faq.question LIKE :search OR faq.answer LIKE :search)', {
        search: `%${query.search.trim()}%`,
      });
    }

    const [faqs, total] = await qb.getManyAndCount();

    return {
      data: faqs.map((faq) => this.mapFaq(faq)),
      total,
      limit,
      offset,
    };
  }

  private mapFaq(faq: Faq) {
    return {
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      is_published: faq.is_published,
      sort_order: faq.sort_order,
      created_by: faq.created_by,
      updated_by: faq.updated_by,
      created_at: faq.created_at,
      updated_at: faq.updated_at,
    };
  }

  private normalizeOptionalString(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }
}
