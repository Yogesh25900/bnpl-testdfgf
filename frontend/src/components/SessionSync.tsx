import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationsStore } from '@/store/notifications.store';
import { walletApi } from '@/api/wallet.api';
import { showNotificationToast } from '@/components/NotificationToast';

/**
 * The single owner of per-session background sync.
 *
 * Mounted once at the router root, so every screen — customer or admin — shares
 * one wallet fetch and one notification poll. Previously MainLayout polled the
 * notification list on its own 30s timer while AdminLayout separately fetched
 * the balance and the unread count, and the Notifications page refetched again
 * on mount. That duplicated requests and left the customer header showing a
 * balance of 0, because MainLayout never fetched the balance at all.
 */

const POLL_INTERVAL_MS = 20_000;

export const SessionSync: React.FC = () => {
  const navigate = useNavigate();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const setWalletBalance = useAuthStore((s) => s.setWalletBalance);

  const sync = useNotificationsStore((s) => s.sync);
  const resetNotifications = useNotificationsStore((s) => s.reset);

  // Guards against overlapping requests when a poll tick and a focus event land
  // together.
  const balanceInFlight = useRef(false);
  const notificationsInFlight = useRef(false);

  const refreshBalance = useCallback(async () => {
    if (balanceInFlight.current) return;
    balanceInFlight.current = true;
    try {
      const wallet = await walletApi.getBalance();
      setWalletBalance(wallet.balance);
    } catch {
      // Non-critical: the header keeps its last known value rather than
      // flickering to 0 on a transient failure.
    } finally {
      balanceInFlight.current = false;
    }
  }, [setWalletBalance]);

  const refreshNotifications = useCallback(async () => {
    if (notificationsInFlight.current) return;
    notificationsInFlight.current = true;
    try {
      const fresh = await sync();

      for (const notification of fresh) {
        showNotificationToast(notification, (link) => navigate(link));

        // A wallet notification means the balance just moved, so pull the new
        // figure instead of waiting for the user to visit the Wallet page.
        if (notification.type?.toLowerCase().startsWith('wallet')) {
          void refreshBalance();
        }
      }
    } finally {
      notificationsInFlight.current = false;
    }
  }, [sync, navigate, refreshBalance]);

  useEffect(() => {
    // Wait for the persisted store to rehydrate, or the first fetch fires
    // without a token and 401s.
    if (!hasHydrated) return;

    if (!isAuthenticated) {
      resetNotifications();
      return;
    }

    let cancelled = false;

    const tick = () => {
      // Don't poll a tab nobody is looking at — this is the bulk of the saving
      // over a naive interval.
      if (document.visibilityState !== 'visible') return;
      if (cancelled) return;
      void refreshNotifications();
    };

    // Immediately on login / page load: this is what fixes the header showing 0.
    void refreshBalance();
    void refreshNotifications();

    const interval = window.setInterval(tick, POLL_INTERVAL_MS);

    // Coming back to the tab should feel instant rather than waiting for the
    // next tick, and re-syncs anything missed while it was hidden.
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshBalance();
        void refreshNotifications();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [hasHydrated, isAuthenticated, refreshBalance, refreshNotifications, resetNotifications]);

  return null;
};

export default SessionSync;
