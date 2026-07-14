import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  Eye,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AdminOrder, AdminUser, adminApi } from '@/api/admin.api';
import { kycApi, KycApplication } from '@/api/kyc.api';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import {
  Avatar,
  Badge,
  IconButton,
  PageHeader,
  StatCard,
  Td,
  Th,
  cardClass,
  formatNpr,
} from '@/components/admin/AdminUI';

const STATUS_TONE: Record<string, string> = {
  processing: 'border-blue-200 bg-blue-50 text-blue-700',
  in_transit: 'border-amber-200 bg-amber-50 text-amber-700',
  delivered: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  cancelled: 'border-red-200 bg-red-50 text-red-700',
};

const DONUT = [
  { key: 'delivered', label: 'Delivered', dot: 'bg-emerald-500', stroke: '#10b981' },
  { key: 'processing', label: 'Processing', dot: 'bg-blue-500', stroke: '#3b82f6' },
  { key: 'in_transit', label: 'In Transit', dot: 'bg-amber-500', stroke: '#f59e0b' },
  { key: 'cancelled', label: 'Cancelled', dot: 'bg-red-500', stroke: '#ef4444' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const Trend: React.FC<{ value: number }> = ({ value }) => {
  const negative = value < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
        negative ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      {negative ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
      {value > 0 ? '+' : ''}
      {value.toFixed(1)}%
    </span>
  );
};

export const AdminDashboardPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Dashboard' }]);
  const navigate = useNavigate();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [kyc, setKyc] = useState<KycApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // There is no dedicated dashboard endpoint — every metric here is derived
      // from the same admin lists the other screens use.
      const [ordersRes, usersRes, kycRes] = await Promise.all([
        adminApi.listOrders({ limit: 200 }),
        adminApi.listUsers({ limit: 200 }),
        kycApi.listAdminKyc().catch(() => ({ data: [] as KycApplication[] }) as any),
      ]);

      setOrders(ordersRes.items);
      setUsers(usersRes.items);
      setKyc(kycRes?.data ?? []);
    } catch (error) {
      appToast.apiError(error, 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const metrics = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const activeUsers = users.filter((u) => u.is_active !== false).length;
    const pendingKyc = kyc.filter(
      (k) => k.status === 'pending' || k.status === 'under_review',
    ).length;

    // Bucket the last 6 months of revenue for the chart.
    const now = new Date();
    const buckets: { label: string; total: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ label: MONTHS[d.getMonth()], total: 0 });
    }

    orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      const d = new Date(o.created_at);
      const monthsAgo =
        (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
      if (monthsAgo >= 0 && monthsAgo < 6) {
        buckets[5 - monthsAgo].total += Number(o.total_amount || 0);
      }
    });

    // Month-over-month change, guarding against a zero baseline.
    const thisMonth = buckets[5].total;
    const lastMonth = buckets[4].total;
    const revenueTrend = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    const statusCounts = DONUT.reduce<Record<string, number>>((acc, s) => {
      acc[s.key] = orders.filter((o) => o.status === s.key).length;
      return acc;
    }, {});

    const dominant = DONUT.map((s) => ({ ...s, count: statusCounts[s.key] })).sort(
      (a, b) => b.count - a.count,
    )[0];

    const dominantPct = orders.length ? Math.round((dominant.count / orders.length) * 100) : 0;

    return {
      revenue,
      revenueTrend,
      activeUsers,
      pendingKyc,
      totalOrders: orders.length,
      buckets,
      statusCounts,
      dominant,
      dominantPct,
    };
  }, [orders, users, kyc]);

  const maxBucket = Math.max(...metrics.buckets.map((b) => b.total), 1);
  const recent = orders.slice(0, 5);

  // Donut geometry: one ring, a dash segment per status.
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  return (
    <div className="space-y-5 py-6">
      <PageHeader title="Admin Dashboard" subtitle="Platform overview and key metrics." />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatNpr(metrics.revenue)}
          icon={<Wallet className="h-5 w-5" />}
          iconTone="bg-emerald-50 text-emerald-600"
          trend={<Trend value={metrics.revenueTrend} />}
        />
        <StatCard
          label="Active Users"
          value={metrics.activeUsers}
          icon={<Users className="h-5 w-5" />}
          iconTone="bg-blue-50 text-blue-600"
          trend={
            <span className="rounded-full bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-500">
              {users.length} total
            </span>
          }
        />
        <StatCard
          label="Pending KYC"
          value={metrics.pendingKyc}
          icon={<AlertCircle className="h-5 w-5" />}
          iconTone="bg-red-50 text-red-600"
          trend={
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-500">
              <Clock className="h-3 w-3" />
              {metrics.pendingKyc} wait
            </span>
          }
        />
        <StatCard
          label="Total Orders"
          value={metrics.totalOrders}
          icon={<ShoppingCart className="h-5 w-5" />}
          iconTone="bg-purple-50 text-purple-600"
          trend={
            <span className="rounded-full bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-500">
              {metrics.statusCounts.delivered ?? 0} delivered
            </span>
          }
        />
      </div>

      {/* Chart + donut */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={`${cardClass} p-6 lg:col-span-2`}>
          <h2 className="text-base font-bold text-gray-900">Platform Growth</h2>
          <p className="mt-0.5 text-sm text-gray-500">Monthly revenue overview • last 6 months</p>

          <div className="mt-8 flex h-64 items-end justify-between gap-6">
            {metrics.buckets.map((b) => (
              <div key={b.label} className="flex flex-1 flex-col items-center gap-3">
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className="w-2.5 rounded-full bg-emerald-500 transition-all"
                    style={{ height: `${Math.max((b.total / maxBucket) * 100, 1)}%` }}
                    title={formatNpr(b.total)}
                  />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {b.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className={`${cardClass} p-6`}>
          <h2 className="text-base font-bold text-gray-900">Order Status</h2>
          <p className="mt-0.5 text-sm text-gray-500">Distribution across orders</p>

          <div className="my-8 flex justify-center">
            <div className="relative h-44 w-44">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                <circle cx="80" cy="80" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="16" />
                {DONUT.map((s) => {
                  const count = metrics.statusCounts[s.key] ?? 0;
                  if (!count || !orders.length) return null;

                  const dash = (count / orders.length) * circumference;
                  const dashOffset = -offsetAccumulator;
                  offsetAccumulator += dash;

                  return (
                    <circle
                      key={s.key}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={s.stroke}
                      strokeWidth="16"
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-gray-900">{metrics.dominantPct}%</span>
                <span className="text-xs text-gray-500">{metrics.dominant?.label}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {DONUT.map((s) => (
              <div key={s.key} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-gray-700">
                  <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.label}
                </span>
                <span className="font-semibold text-gray-900">
                  {metrics.statusCounts[s.key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className={cardClass}>
        <div className="flex items-center justify-between p-6">
          <div>
            <h2 className="text-base font-bold text-gray-900">Recent Transactions</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              The latest {recent.length} orders processed
            </p>
          </div>
          <button
            onClick={() => navigate('/admin/orders')}
            className="text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
          >
            View All
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem]">
            <thead className="border-y border-gray-100 bg-gray-50/60">
              <tr>
                <Th>Order ID</Th>
                <Th>Customer</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recent.map((o) => (
                <tr key={o.id} className="transition hover:bg-gray-50">
                  <Td className="font-medium text-gray-900">{o.order_number}</Td>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={o.customer_name} src={o.customer_photo_url} size="sm" square />
                      <span className="text-sm text-gray-700">{o.customer_name ?? 'Unknown'}</span>
                    </span>
                  </Td>
                  <Td className="font-semibold text-gray-900">{formatNpr(o.total_amount)}</Td>
                  <Td>
                    <Badge tone={STATUS_TONE[o.status] ?? STATUS_TONE.processing}>
                      {o.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <IconButton label="View order" onClick={() => navigate('/admin/orders')}>
                      <Eye className="h-4 w-4" />
                    </IconButton>
                  </Td>
                </tr>
              ))}

              {!loading && recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center text-sm text-gray-500">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
