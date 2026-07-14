import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
  Package,
  Wallet,
  ShieldCheck,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { useNotificationsStore } from '@/store/notifications.store';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import type { AppNotification } from '@/api/notifications.api';

type Filter = 'all' | 'unread';

/** Notification `type` values are free-form strings from the backend, so match
 *  on a prefix rather than an exhaustive list. */
const visualsFor = (type: string) => {
  const t = (type || '').toLowerCase();

  if (t.startsWith('order')) {
    return { icon: Package, fg: 'text-blue-600', bg: 'bg-blue-50', unread: 'bg-blue-50/60' };
  }
  if (t.startsWith('kyc')) {
    return { icon: ShieldCheck, fg: 'text-amber-600', bg: 'bg-amber-50', unread: 'bg-amber-50/60' };
  }
  if (t.startsWith('payment') || t.startsWith('repayment')) {
    return { icon: AlertCircle, fg: 'text-rose-600', bg: 'bg-rose-50', unread: 'bg-rose-50/60' };
  }
  if (t.startsWith('wallet') || t.startsWith('withdraw')) {
    return { icon: Wallet, fg: 'text-emerald-600', bg: 'bg-emerald-50', unread: 'bg-emerald-50/60' };
  }
  if (t.startsWith('feedback') || t.startsWith('support')) {
    return { icon: MessageSquare, fg: 'text-violet-600', bg: 'bg-violet-50', unread: 'bg-violet-50/60' };
  }
  return { icon: Info, fg: 'text-gray-600', bg: 'bg-gray-100', unread: 'bg-gray-50' };
};

const formatWhen = (iso: string) => {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';

  const diffMs = Date.now() - then.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;

  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const NotificationRow: React.FC<{
  notification: AppNotification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ notification, onMarkRead, onDelete }) => {
  const { icon: Icon, fg, bg, unread } = visualsFor(notification.type);
  const isUnread = !notification.is_read;

  return (
    <div
      className={`flex items-start gap-4 rounded-2xl border p-4 transition ${
        isUnread ? `border-gray-200 ${unread}` : 'border-gray-200 bg-white hover:bg-gray-50'
      }`}
    >
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${bg}`}>
        <Icon className={`h-5 w-5 ${fg}`} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h3
            className={`text-sm font-semibold ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}
          >
            {notification.title}
          </h3>
          {isUnread && (
            <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
          )}
        </div>

        <p className={`text-sm ${isUnread ? 'text-gray-700' : 'text-gray-500'}`}>
          {notification.body}
        </p>

        <p className="mt-2 text-xs text-gray-400">{formatWhen(notification.created_at)}</p>
      </div>

      <div className="flex flex-shrink-0 items-center gap-1">
        {isUnread && (
          <button
            onClick={() => onMarkRead(notification.id)}
            title="Mark as read"
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-200 hover:text-emerald-600"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => onDelete(notification.id)}
          title="Delete"
          className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-200 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Notifications' }]);

  const {
    notifications,
    unreadCount,
    loading,
    error,
    ensureLoaded,
    markRead,
    markAllRead,
    remove,
    clearAll,
  } = useNotificationsStore();

  const [filter, setFilter] = useState<Filter>('all');

  // <SessionSync /> already loads and polls the list. Only fetch if this page
  // somehow mounted before that first load landed, so we never double-request.
  useEffect(() => {
    void ensureLoaded();
  }, [ensureLoaded]);

  const visible = useMemo(
    () => (filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications),
    [notifications, filter],
  );

  return (
    <div className="min-h-screen bg-[#f0f2f8] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
              <Bell className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
              <p className="text-sm text-gray-500">
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                  : "You're all caught up"}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead()}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Mark all as read
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={() => clearAll()}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="mb-4 inline-flex rounded-xl border border-gray-200 bg-white p-1">
          {(['all', 'unread'] as Filter[]).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition ${
                filter === key
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {key}
              {key === 'unread' && unreadCount > 0 && (
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] ${
                    filter === key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* List */}
        {loading && notifications.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-12 text-gray-500 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Loading notifications…</span>
          </div>
        ) : visible.length > 0 ? (
          <div className="space-y-3">
            {visible.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onMarkRead={markRead}
                onDelete={remove}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <Bell className="mx-auto mb-4 h-14 w-14 text-gray-200" />
            <p className="text-lg font-semibold text-gray-700">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications'}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {filter === 'unread'
                ? "You've read everything here."
                : 'Updates about your orders, payments and KYC will show up here.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
