import { create } from 'zustand';
import { AppNotification, notificationsApi } from '@/api/notifications.api';

interface NotificationsState {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;

  /** True once a list has been loaded at least once this session. */
  initialized: boolean;
  /** Ids we have already shown the user, so a poll never re-toasts them. */
  knownIds: string[];

  /**
   * Poll the server. Returns notifications that arrived since the previous
   * sync, so the caller can surface them (toast) exactly once. Returns [] on
   * the very first sync — everything is "new" then, and replaying a user's
   * whole backlog as toasts on login would be obnoxious.
   */
  sync: () => Promise<AppNotification[]>;

  /** Load once if we never have. Used by pages so they do not refetch needlessly. */
  ensureLoaded: () => Promise<void>;

  fetch: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  reset: () => void;
}

const countUnread = (items: AppNotification[]) => items.filter((n) => !n.is_read).length;

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
  initialized: false,
  knownIds: [],

  sync: async () => {
    const wasInitialized = get().initialized;
    const known = new Set(get().knownIds);

    try {
      const { items } = await notificationsApi.list({ limit: 50 });

      set({
        notifications: items,
        unreadCount: countUnread(items),
        knownIds: items.map((n) => n.id),
        initialized: true,
        loading: false,
        error: null,
      });

      if (!wasInitialized) return [];

      // Only unread arrivals are worth interrupting the user for.
      return items.filter((n) => !known.has(n.id) && !n.is_read);
    } catch (err: any) {
      // A failed poll is not worth surfacing — the next tick will retry. Only
      // record the error if we have nothing at all to show.
      if (!get().initialized) {
        set({
          error: err?.response?.data?.message ?? err?.message ?? 'Failed to load notifications',
          loading: false,
        });
      }
      return [];
    }
  },

  ensureLoaded: async () => {
    if (get().initialized || get().loading) return;
    set({ loading: true });
    await get().sync();
  },

  fetch: async () => {
    set({ loading: true, error: null });
    await get().sync();
  },

  refreshUnreadCount: async () => {
    try {
      const count = await notificationsApi.unreadCount();
      set({ unreadCount: count });
    } catch {
      // The bell badge is non-critical — stay silent rather than surfacing an error.
    }
  },

  markRead: async (id: string) => {
    const previous = get().notifications;
    if (!previous.some((n) => n.id === id && !n.is_read)) return;

    // Optimistic: flip it locally so the UI reacts instantly, roll back on failure.
    const next = previous.map((n) => (n.id === id ? { ...n, is_read: true } : n));
    set({ notifications: next, unreadCount: countUnread(next) });

    try {
      await notificationsApi.markRead(id);
    } catch {
      set({ notifications: previous, unreadCount: countUnread(previous) });
    }
  },

  markAllRead: async () => {
    const previous = get().notifications;
    const next = previous.map((n) => ({ ...n, is_read: true }));
    set({ notifications: next, unreadCount: 0 });

    try {
      await notificationsApi.markAllRead();
    } catch {
      set({ notifications: previous, unreadCount: countUnread(previous) });
    }
  },

  remove: async (id: string) => {
    const previous = get().notifications;
    const next = previous.filter((n) => n.id !== id);
    set({ notifications: next, unreadCount: countUnread(next) });

    try {
      await notificationsApi.remove(id);
    } catch {
      set({ notifications: previous, unreadCount: countUnread(previous) });
    }
  },

  clearAll: async () => {
    const previous = get().notifications;
    set({ notifications: [], unreadCount: 0, knownIds: [] });

    try {
      await notificationsApi.removeAll();
    } catch {
      set({
        notifications: previous,
        unreadCount: countUnread(previous),
        knownIds: previous.map((n) => n.id),
      });
    }
  },

  reset: () =>
    set({
      notifications: [],
      unreadCount: 0,
      loading: false,
      error: null,
      initialized: false,
      knownIds: [],
    }),
}));
