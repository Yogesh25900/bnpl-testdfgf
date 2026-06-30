import axios, { AxiosInstance } from 'axios';
import { useAuthStore, waitForAuthHydration } from '@/store/auth.store';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api/v1';

// Uploaded files (avatars, KYC docs, product images) are served from the server
// root, not from under the /api/v1 prefix.
const MEDIA_BASE_URL = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

/**
 * Turn a stored media path into a browsable URL. Absolute URLs and data URIs
 * are passed through untouched; relative upload paths are resolved against the
 * API origin. Returns undefined for empty values so callers can branch on it.
 */
export const resolveMediaUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;

  const value = path.trim();
  if (!value) return undefined;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;

  return `${MEDIA_BASE_URL}/${value.replace(/^\/+/, '')}`;
};

const client: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Include cookies
});

let refreshPromise: Promise<string> | null = null;

const getAccessToken = () =>
  useAuthStore.getState().accessToken || localStorage.getItem('access_token');

const getRefreshToken = () =>
  useAuthStore.getState().refreshToken || localStorage.getItem('refresh_token');

const applyNewAccessToken = (accessToken: string) => {
  useAuthStore.getState().setAccessToken(accessToken);
  client.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
};

const setBearerToken = (headers: any, accessToken: string) => {
  if (!headers) {
    return;
  }

  if (typeof headers.set === 'function') {
    headers.set('Authorization', `Bearer ${accessToken}`);
    return;
  }

  headers.Authorization = `Bearer ${accessToken}`;
  headers.authorization = `Bearer ${accessToken}`;
};

const clearAuthAndRedirect = () => {
  useAuthStore.getState().logout();
  window.location.href = '/login';
};

client.interceptors.request.use(async (config) => {
  await waitForAuthHydration();

  const token = getAccessToken();
  if (token) {
    setBearerToken(config.headers, token);
  }

  return config;
});

// Add response interceptor for token refresh
client.interceptors.response.use(
  (response) => {
    // Some backend services return a 200 HTTP status with an envelope
    // like { code: 403, msg: 'permission error' }. Treat numeric codes
    // >= 400 as errors so callers receive a rejected promise.
    try {
      const body = response?.data;
      const envelopeCode = body?.code ?? body?.status ?? null;
      const envelopeMsg = body?.msg ?? body?.message ?? body?.error ?? null;
      if (typeof envelopeCode === 'number' && envelopeCode >= 400) {
        // Log details to help debugging of 200-with-error-envelope cases
        // (these often come from proxy services or third-party integrations)
        // eslint-disable-next-line no-console
        console.error('[api-envelope-error]', { envelopeCode, envelopeMsg, url: response.config?.url, data: body });

        const err: any = new Error(envelopeMsg || 'API error');
        err.response = response;
        err.httpStatus = response.status;
        err.apiCode = envelopeCode;
        err.apiMessage = envelopeMsg;
        throw err;
      }
    } catch (e) {
      // rethrow to be handled by error interceptor below
      throw e;
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || '';

    if (requestUrl.includes('/auth/refresh')) {
      clearAuthAndRedirect();
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = getRefreshToken();
            if (!refreshToken) {
              throw new Error('No refresh token');
            }

            const response = await client.post('/auth/refresh', {
              refresh_token: refreshToken,
            });

            const { access_token, refresh_token } = response.data.data;
            useAuthStore.getState().setTokens(access_token, refresh_token);
            return access_token;
          })().finally(() => {
            refreshPromise = null;
          });
        }

        const accessToken = await refreshPromise;
        applyNewAccessToken(accessToken);
        setBearerToken(originalRequest.headers, accessToken);

        return client(originalRequest);
      } catch (err) {
        clearAuthAndRedirect();
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  },
);

export default client;
