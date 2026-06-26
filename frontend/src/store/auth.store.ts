import { create } from 'zustand';
import { persist } from 'zustand/middleware';

let authHydrationResolve: (() => void) | null = null;
const authHydrationPromise = new Promise<void>((resolve) => {
  authHydrationResolve = resolve;
});

export interface User {
  id: string;
  phone: string;
  // The API returns these as nullable — a user exists before they've filled in
  // a name, and onboarding_step is null once onboarding is complete.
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
  kyc_rejection_reason?: string | null;
  kyc_resubmission_count?: number;
  kyc_submitted_at?: string | null;
  kyc_verified_at?: string | null;
  kyc_reviewed_at?: string | null;
  wallet_balance?: number;
}

interface AuthStore {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  setUser: (user: User | null) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setAccessToken: (token: string) => void;
  setWalletBalance: (balance: number) => void;
  logout: () => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      hasHydrated: false,

      setUser: (user) =>
        set((state) => ({
          user: user
            ? {
                ...user,
                wallet_balance: user.wallet_balance ?? state.user?.wallet_balance,
              }
            : null,
          isAuthenticated: !!user,
          hasHydrated: true,
        })),

      setTokens: (accessToken, refreshToken) =>
        {
          localStorage.setItem('access_token', accessToken);
          localStorage.setItem('refresh_token', refreshToken);
          set({
            accessToken,
            refreshToken,
            isAuthenticated: !!accessToken,
            hasHydrated: true,
          });
        },

      setAccessToken: (accessToken) =>
        {
          localStorage.setItem('access_token', accessToken);
          set({
            accessToken,
            isAuthenticated: !!accessToken,
            hasHydrated: true,
          });
        },

      setWalletBalance: (balance) =>
        set((state) => ({
          user: state.user
            ? {
                ...state.user,
                wallet_balance: balance,
              }
            : state.user,
        })),

      logout: () =>
        {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            hasHydrated: true,
          });
        },

      setHasHydrated: (hydrated) =>
        set({
          hasHydrated: hydrated,
        }),
    }),
    {
      name: 'auth-storage',
      onRehydrateStorage: () => (state) => {
        if (!state) return;

        if (state.accessToken) {
          localStorage.setItem('access_token', state.accessToken);
        }

        if (state.refreshToken) {
          localStorage.setItem('refresh_token', state.refreshToken);
        }

        state.isAuthenticated = !!state.accessToken;

        // Always mark as hydrated when done
        state.hasHydrated = true;
        authHydrationResolve?.();
      },
    },
  ),
);

export const waitForAuthHydration = async () => {
  if (useAuthStore.getState().hasHydrated) {
    return;
  }

  await authHydrationPromise;
};
