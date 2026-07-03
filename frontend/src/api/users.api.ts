import client from './client';

export interface UserProfile {
  id: string;
  phone: string;
  full_name: string | null;
  email?: string | null;
  role: string;
  trust_score: number;
  kyc_status: string;
  onboarding_step: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  address_ward?: string | null;
  address_district?: string | null;
  profile_photo_url?: string | null;
  kyc_submitted_at?: string | null;
  kyc_verified_at?: string | null;
  kyc_reviewed_at?: string | null;
  kyc_rejection_reason?: string | null;
  kyc_resubmission_count?: number;
}

export interface UpdateProfilePayload {
  full_name?: string;
  email?: string;
  date_of_birth?: string;
  gender?: string;
  address_ward?: string;
  address_district?: string;
  profile_photo_url?: string;
}

const unwrapResponse = <T>(response: any): T => {
  return response.data?.data ?? response.data;
};

export const usersApi = {
  getMe: async () => {
    const response = await client.get('/users/me');
    return unwrapResponse<UserProfile>(response);
  },

  updateMe: async (payload: UpdateProfilePayload) => {
    const response = await client.put('/users/me', payload);
    return unwrapResponse<UserProfile>(response);
  },

  /** Uploads the photo and persists profile_photo_url server-side in one call. */
  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('photo', file);
    const response = await client.post('/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapResponse<UserProfile>(response);
  },

  uploadKyc: async (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('documents', file));
    const response = await client.post('/users/me/kyc', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapResponse<UserProfile>(response);
  },
};
