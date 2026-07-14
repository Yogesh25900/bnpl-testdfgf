import client from './client';

export type KycStatus =
  | 'pending'
  | 'submitted'
  | 'under_review'
  | 'info_required'
  | 'verified'
  | 'rejected';
// Mirrors the backend KycApplicationStatus enum, including the reviewer's
// "more information needed" state.
export type KycApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'info_required'
  | 'verified'
  | 'rejected';
export type KycDocumentType = 'id_front' | 'id_back' | 'selfie';
export type KycIdType = 'citizenship' | 'passport' | 'driving_license' | 'national_id';

export interface KycDocument {
  id: string;
  document_type: KycDocumentType;
  field_name: string;
  original_name: string;
  file_name: string;
  mime_type: string;
  size: number;
  storage_path: string;
  uploaded_at: string;
}

export interface KycApplication {
  id: string;
  application_number: string;
  user_id: string;
  full_name: string;
  date_of_birth: string;
  address_line_1: string;
  address_line_2: string | null;
  ward: string;
  district: string;
  province: string;
  country: string;
  id_type: KycIdType;
  id_number: string;
  id_issued_at: string | null;
  id_expires_at: string | null;
  status: KycApplicationStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  submitted_at: string | null;
  documents: KycDocument[];
}

export interface KycUserSummary {
  id: string;
  phone: string;
  full_name: string | null;
  email: string | null;
  role: string;
  trust_score: number;
  kyc_status: KycStatus;
  kyc_rejection_reason: string | null;
  kyc_resubmission_count: number;
  kyc_submitted_at: string | null;
  kyc_verified_at: string | null;
  kyc_reviewed_at: string | null;
  onboarding_step: string | null;
  date_of_birth: string | null;
  gender: string | null;
  address_ward: string | null;
  address_district: string | null;
  profile_photo_url: string | null;
}

export interface GetMyKycResponse {
  user: KycUserSummary;
  current_application: KycApplication | null;
}

export interface ReviewKycPayload {
  status: 'verified' | 'rejected';
  rejection_reason?: string;
  review_note?: string;
}

const unwrap = <T>(response: any): T => response.data?.data ?? response.data;

export const kycApi = {
  getMyKyc: async () => {
    const response = await client.get('/users/me/kyc');
    return unwrap<GetMyKycResponse>(response);
  },

  submitKyc: async (formData: FormData) => {
    const response = await client.post('/users/me/kyc', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap<GetMyKycResponse>(response);
  },

  listAdminKyc: async () => {
    const response = await client.get('/admin/kyc');

    // This endpoint answers with { data, total, limit, offset }. The shared
    // unwrap() would peel that down to the bare array, and the caller reading
    // `.data` off an array would silently get undefined — an always-empty list.
    const payload = response.data;
    const items: KycApplication[] = Array.isArray(payload) ? payload : payload?.data ?? [];

    return { data: items, total: payload?.total ?? items.length };
  },

  getAdminKyc: async (applicationId: string) => {
    const response = await client.get(`/admin/kyc/${applicationId}`);
    return unwrap<{ application: KycApplication; user: KycUserSummary }>(response);
  },

  reviewAdminKyc: async (applicationId: string, payload: ReviewKycPayload) => {
    const response = await client.post(`/admin/kyc/${applicationId}/review`, payload);
    return unwrap<{ application: KycApplication; user: KycUserSummary }>(response);
  },

  getAdminDocumentBlob: async (applicationId: string, documentId: string) => {
    const response = await client.get(`/admin/kyc/${applicationId}/documents/${documentId}`, {
      responseType: 'blob',
    });
    return response.data as Blob;
  },
};