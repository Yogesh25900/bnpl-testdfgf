import client from './client';

export interface RequestOtpPayload {
  phone: string;
}

export interface VerifyOtpPayload {
  phone: string;
  otp: string;
  device_id?: string;
}

export interface RegisterPayload {
  phone: string;
  otp: string;
  full_name: string;
  email?: string;
  device_id?: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    phone: string;
    full_name: string;
    role: string;
    trust_score: number;
    kyc_status: string;
    onboarding_step: string;
  };
}

export const authApi = {
  requestOtp: (payload: RequestOtpPayload) =>
    client.post<any, any>('/auth/otp/request', payload),

  verifyOtp: (payload: VerifyOtpPayload) =>
    client.post<any, any>('/auth/otp/verify', payload),

  register: (payload: RegisterPayload) =>
    client.post<any, any>('/auth/register', payload),

  logout: (payload: { refresh_token: string }) =>
    client.post<any, any>('/auth/logout', payload),

  refreshToken: (refreshToken: string) =>
    client.post<any, any>('/auth/refresh', {
      refresh_token: refreshToken,
    }),
};
