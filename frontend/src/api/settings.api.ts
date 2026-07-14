import client from './client';

// Settings are stored as loose key/value rows, so the shape is a flat map.
export interface SupportSettings {
  support_email?: string;
  support_phone?: string;
  support_hours?: string;
  live_chat_enabled?: string | boolean;
  [key: string]: any;
}

export type SiteSettings = Record<string, any>;

const unwrap = <T>(response: any): T => response.data?.data ?? response.data;

export const settingsApi = {
  // Public: used by the customer Support page.
  getSupport: async () => {
    const response = await client.get('/settings/support');
    return unwrap<SupportSettings>(response) ?? {};
  },

  getAll: async () => {
    const response = await client.get('/admin/settings');
    return unwrap<SiteSettings>(response) ?? {};
  },

  // Bulk upsert: send only the keys you want to change.
  updateBulk: async (payload: SiteSettings) => {
    const response = await client.put('/admin/settings', payload);
    return unwrap<SiteSettings>(response) ?? {};
  },
};
