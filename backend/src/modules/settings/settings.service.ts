import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SiteSettings } from '../../database/entities/site-settings.entity';

// Fallbacks used until an admin overrides them from the Support Settings tab.
export const SUPPORT_DEFAULTS: Record<string, string> = {
  support_chat_enabled: 'true',
  support_chat_availability: 'Available 24/7',
  support_email: 'support@sajilokishta.com',
  support_email_response: 'Response within 24 hours',
  support_phone: '+977 1 4123456',
  support_phone_hours: 'Mon-Fri 9AM-6PM',
};

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(SiteSettings)
    private readonly repo: Repository<SiteSettings>,
  ) {}

  async getAll(): Promise<Record<string, string>> {
    const rows = await this.repo.find();
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return { ...SUPPORT_DEFAULTS, ...stored };
  }

  async getSupportSettings(): Promise<Record<string, string>> {
    const all = await this.getAll();
    return Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith('support_')));
  }

  async updateBulk(settings: Record<string, string>): Promise<Record<string, string>> {
    for (const [key, value] of Object.entries(settings)) {
      await this.repo.upsert({ key, value }, { conflictPaths: ['key'] });
    }
    return this.getAll();
  }
}
