import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CheckCircle2,
  FileCheck,
  MessageSquare,
  Package,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { AppNotification } from '@/api/notifications.api';
import { useNotificationsStore } from '@/store/notifications.store';
import { notify } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';

type Filter = 'all' | 'unread' | 'order' | 'kyc' | 'user' | 'feedback';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'order', label: 'Orders' },
  { key: 'kyc', label: 'KYC' },
  { key: 'user', label: 'Users' },
  { key: 'feedback', label: 'Feedback' },
];

// Notification `type` values are free-form strings on the backend, so match on
// a prefix rather than an exact enum.
const matchesType = (n: AppNotification, filter: Filter) =>
  (n.type ?? '').toLowerCase().includes(filter);

const iconFor = (type: string) => {
  const t = (type ?? '').toLowerCase();
  if (t.includes('order')) return { Icon: Package, tone: 'bg-blue-50 text-blue-600' };
  if (t.includes('kyc')) return { Icon: FileCheck, tone: 'bg-emerald-50 text-emerald-600' };
  if (t.includes('feedback')) return { Icon: MessageSquare, tone: 'bg-amber-50 text-amber-600' };
  if (t.includes('user')) return { Icon: Users, tone: 'bg-purple-50 text-purple-600' };
  return { Icon: Bell, tone: 'bg-gray-100 text-gray-500' };
};

const formatWhen = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const AdminNotificationsPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Notifications' }]);

  const {
    notifications: items,
    loading,
    fetch,
    markRead,
    markAllRead,
    remove,
    clearAll,
  } = useNotificationsStore();

  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    fetch();
  }, [fetch]);

  const stats = useMemo(
    () => ({
      total: items.length,
      unread: items.filter((n) => !n.is_read).length,
      orders: items.filter((n) => matchesType(n, 'order')).length,
      kyc: items.filter((n) => matchesType(n, 'kyc')).length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'unread') return items.filter((n) => !n.is_read);
    return items.filter((n) => matchesType(n, filter));
  }, [items, filter]);

  const handleMarkAllRead = async () => {
    await markAllRead();
    notify.success('All notifications marked as read.');
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all notifications? This cannot be undone.')) return;
    await clearAll();
    notify.success('Notifications cleared.');
  };

  const statCards = [
    { label: 'Total', value: stats.total, Icon: Bell, tone: 'bg-gray-100 text-gray-500' },
    { label: 'Unread', value: stats.unread, Icon: BellRing, tone: 'bg-red-50 text-red-600' },
    { label: 'Orders', value: stats.orders, Icon: Package, tone: 'bg-blue-50 text-blue-600' },
    { label: 'KYC', value: stats.kyc, Icon: FileCheck, tone: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="space-y-5 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
            Admin Panel
          </p>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => fetch()}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={handleMarkAllRead}
            disabled={stats.unread === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>

          <button
            onClick={handleClearAll}
            disabled={stats.total === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            Clear all
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map(({ label, value, Icon, tone }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div className={`flex-shrink-0 rounded-xl p-3 ${tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm font-medium text-gray-700">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-1 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              filter === key ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {label}
            {key === 'unread' && stats.unread > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  filter === key ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
                }`}
              >
                {stats.unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {visible.map((n) => {
          const { Icon, tone } = iconFor(n.type);
          return (
            <div
              key={n.id}
              className={`flex items-start gap-4 rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                n.is_read ? 'border-gray-200' : 'border-emerald-200'
              }`}
            >
              <div className={`flex-shrink-0 rounded-xl p-3 ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900">{n.title}</p>
                  {!n.is_read && (
                    <span
                      aria-label="Unread"
                      className="h-2 w-2 flex-shrink-0 rounded-full bg-blue-500"
                    />
                  )}
                </div>
                <p className="mt-0.5 text-sm text-gray-500">{n.body}</p>
              </div>

              <div className="flex flex-shrink-0 items-center gap-3">
                <span className="hidden text-xs text-gray-400 sm:block">
                  {formatWhen(n.created_at)}
                </span>

                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    aria-label="Mark as read"
                    title="Mark as read"
                    className="rounded-lg p-1.5 text-gray-300 transition hover:bg-emerald-50 hover:text-emerald-600"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                )}

                <button
                  onClick={() => remove(n.id)}
                  aria-label="Delete notification"
                  title="Delete"
                  className="rounded-lg p-1.5 text-gray-300 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}

        {!loading && visible.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white py-16 shadow-sm">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50">
              <BellOff className="h-8 w-8 text-gray-300" />
            </div>
            <p className="text-sm text-gray-500">You&apos;re all caught up.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminNotificationsPage;
