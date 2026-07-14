import React from 'react';
import { toast } from 'react-toastify';
import {
  AlertCircle,
  Info,
  MessageSquare,
  Package,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { AppNotification } from '@/api/notifications.api';

/**
 * Notification `type` is a free-form string from the backend, so match on a
 * prefix rather than an exhaustive union — an unknown type still renders.
 */
const visualsFor = (type: string): { Icon: LucideIcon; fg: string; bg: string } => {
  const t = (type || '').toLowerCase();

  if (t.startsWith('order')) return { Icon: Package, fg: 'text-blue-600', bg: 'bg-blue-50' };
  if (t.startsWith('kyc')) return { Icon: ShieldCheck, fg: 'text-amber-600', bg: 'bg-amber-50' };
  if (t.startsWith('payment') || t.startsWith('repayment')) {
    return { Icon: AlertCircle, fg: 'text-rose-600', bg: 'bg-rose-50' };
  }
  if (t.startsWith('wallet') || t.startsWith('withdraw')) {
    return { Icon: Wallet, fg: 'text-emerald-600', bg: 'bg-emerald-50' };
  }
  if (t.startsWith('feedback') || t.startsWith('support')) {
    return { Icon: MessageSquare, fg: 'text-violet-600', bg: 'bg-violet-50' };
  }
  return { Icon: Info, fg: 'text-gray-600', bg: 'bg-gray-100' };
};

const NotificationToastBody: React.FC<{ notification: AppNotification }> = ({ notification }) => {
  const { Icon, fg, bg } = visualsFor(notification.type);

  return (
    <div className="flex items-start gap-3">
      <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${bg}`}>
        <Icon className={fg} size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900">{notification.title}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{notification.body}</p>
        <p className="mt-1 text-[10px] text-gray-400">
          {new Date(notification.created_at).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
};

/**
 * Pop a notification. react-toastify stacks these, so several arriving at once
 * queue rather than replacing one another. `toastId` is the notification id, so
 * the same notification can never be shown twice even if two syncs race.
 */
export const showNotificationToast = (
  notification: AppNotification,
  onNavigate: (link: string) => void,
) => {
  const link = (notification.data as { link?: string } | null)?.link;

  toast(<NotificationToastBody notification={notification} />, {
    toastId: notification.id,
    position: 'top-right',
    autoClose: 6000,
    closeOnClick: false, // the body handles the click so dismiss (X) still works
    onClick: link ? () => onNavigate(link) : undefined,
    className: link ? 'cursor-pointer' : undefined,
  });
};
