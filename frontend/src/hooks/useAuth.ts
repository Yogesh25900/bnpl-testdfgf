import { useAuthStore } from '@/store/auth.store';

export const useAuth = () => {
  const store = useAuthStore();

  return {
    user: store.user,
    accessToken: store.accessToken,
    refreshToken: store.refreshToken,
    isAuthenticated: store.isAuthenticated,
    hasHydrated: store.hasHydrated,
    setUser: store.setUser,
    setTokens: store.setTokens,
    setAccessToken: store.setAccessToken,
    logout: store.logout,
  };
};
