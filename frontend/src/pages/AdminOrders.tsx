import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Clock,
  Download,
  Eye,
  Filter,
  MoreVertical,
  Pencil,
  TrendingDown,
  TrendingUp,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { AdminOrder, adminApi } from '@/api/admin.api';
import { OrderStatus } from '@/api/orders.api';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import { getOrderProductImage } from '@/utils/product-media';
import {
  Badge,
  EmptyRow,
  IconButton,
  PageHeader,
  Pagination,
  StatCard,
  Td,
  Th,
  cardClass,
  formatDate,
  inputClass,
} from '@/components/admin/AdminUI';

const PAGE_SIZE = 4;

const STATUSES: OrderStatus[] = ['processing', 'in_transit', 'delivered', 'cancelled'];

const STATUS_META: Record<string, { tone: string; icon: React.ReactNode; label: string }> = {
  processing: {
    tone: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: <Clock className="h-3.5 w-3.5" />,
    label: 'Processing',
  },
  in_transit: {
    tone: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: <Zap className="h-3.5 w-3.5" />,
    label: 'In Transit',
  },
  delivered: {
    tone: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: <Truck className="h-3.5 w-3.5" />,
    label: 'Delivered',
  },
  cancelled: {
    tone: 'border-red-200 bg-red-50 text-red-700',
    icon: <X className="h-3.5 w-3.5" />,
    label: 'Cancelled',
  },
};

export const AdminOrdersPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Orders' }]);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'' | OrderStatus>('');
  const [search, setSearch] = useState('');

  const [detail, setDetail] = useState<AdminOrder | null>(null);
  const [editing, setEditing] = useState<AdminOrder | null>(null);
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('processing');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await adminApi.listOrders({ limit: 200 });
      setOrders(items);
    } catch (error) {
      appToast.apiError(error, 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = !statusFilter || o.status === statusFilter;
      const matchesTerm =
        !term ||
        o.order_number.toLowerCase().includes(term) ||
        o.product_name.toLowerCase().includes(term) ||
        (o.customer_name ?? '').toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  }, [orders, statusFilter, search]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const ordersToday = orders.filter((o) => new Date(o.created_at).toDateString() === today).length;
    const pendingShipments = orders.filter(
      (o) => o.status === 'processing' || o.status === 'in_transit',
    ).length;

    const now = new Date();
    const sumForMonthsAgo = (offset: number) => {
      const target = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      return orders
        .filter((o) => {
          if (o.status === 'cancelled') return false;
          const d = new Date(o.created_at);
          return (
            d.getMonth() === target.getMonth() && d.getFullYear() === target.getFullYear()
          );
        })
        .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    };

    const thisMonth = sumForMonthsAgo(0);
    const lastMonth = sumForMonthsAgo(1);
    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    return { ordersToday, pendingShipments, growth };
  }, [orders]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const startEdit = (order: AdminOrder) => {
    setEditing(order);
    setDraftStatus(order.status);
  };

  const handleSaveStatus = async () => {
    if (!editing) return;

    setSaving(true);
    try {
      await adminApi.updateOrderStatus(editing.id, draftStatus);
      appToast.success(`Order ${editing.order_number} marked ${STATUS_META[draftStatus].label}.`);
      setEditing(null);
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to update the order status');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const header = ['Order #', 'Product', 'Customer', 'Amount', 'Status', 'Ordered On'];
    const body = visible.map((o) => [
      o.order_number,
      o.product_name,
      o.customer_name ?? '',
      o.total_amount,
      o.status,
      new Date(o.created_at).toISOString(),
    ]);

    // Quote every cell so product names containing commas survive the round trip.
    const csv = [header, ...body]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    appToast.success(`Exported ${visible.length} orders.`);
  };

  return (
    <div className="space-y-5 py-6">
      <PageHeader
        title="Order Management"
        subtitle="Oversee and manage customer installments and delivery cycles."
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Orders Today"
          value={stats.ordersToday}
          icon={<ClipboardList className="h-5 w-5" />}
          iconTone="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Pending Shipments"
          value={stats.pendingShipments}
          icon={<Truck className="h-5 w-5" />}
          iconTone="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Revenue Growth"
          value={`${stats.growth > 0 ? '+' : ''}${stats.growth.toFixed(1)}%`}
          valueTone={stats.growth < 0 ? 'text-red-600' : 'text-emerald-600'}
          icon={
            stats.growth < 0 ? (
              <TrendingDown className="h-5 w-5" />
            ) : (
              <TrendingUp className="h-5 w-5" />
            )
          }
          iconTone="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Table */}
      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-6">
          <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters((s) => !s)}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <Filter className="h-4 w-4" />
              Filter
            </button>

            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 bg-gray-50/60 px-6 py-4">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search order #, product or customer..."
              className={`${inputClass} max-w-xs bg-white`}
            />

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as '' | OrderStatus);
                setPage(1);
              }}
              className={`${inputClass} w-auto bg-white`}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>

            {(search || statusFilter) && (
              <button
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setPage(1);
                }}
                className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
              >
                Clear
              </button>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem]">
            <thead className="border-y border-gray-100 bg-gray-50/60">
              <tr>
                <Th>Order #</Th>
                <Th>Product</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Ordered On</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {rows.map((o) => {
                const meta = STATUS_META[o.status] ?? STATUS_META.processing;
                return (
                  <tr key={o.id} className="transition hover:bg-gray-50">
                    <Td className="font-semibold text-gray-900">{o.order_number}</Td>

                    <Td>
                      <span className="flex items-center gap-3">
                        <img
                          src={getOrderProductImage(o)}
                          alt=""
                          className="h-10 w-10 flex-shrink-0 rounded-lg border border-gray-200 bg-gray-50 object-cover"
                        />
                        <span className="text-sm text-gray-700">{o.product_name}</span>
                      </span>
                    </Td>

                    <Td className="font-bold text-gray-900">
                      Rs. {Number(o.total_amount).toLocaleString()}
                    </Td>

                    <Td>
                      <Badge tone={meta.tone}>
                        {meta.icon}
                        {meta.label}
                      </Badge>
                    </Td>

                    <Td className="text-sm text-gray-500">{formatDate(o.created_at)}</Td>

                    <Td>
                      <span className="flex items-center justify-end gap-1">
                        <IconButton label="View order" onClick={() => setDetail(o)}>
                          <Eye className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Edit status" onClick={() => startEdit(o)}>
                          <Pencil className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="More" onClick={() => setDetail(o)}>
                          <MoreVertical className="h-4 w-4" />
                        </IconButton>
                      </span>
                    </Td>
                  </tr>
                );
              })}

              {!loading && rows.length === 0 && (
                <EmptyRow colSpan={6} message="No orders match your filters." />
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={currentPage}
          pageCount={pageCount}
          onChange={setPage}
          summary={
            visible.length
              ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1} to ${Math.min(
                  currentPage * PAGE_SIZE,
                  visible.length,
                )} of ${visible.length} entries`
              : undefined
          }
        />
      </div>

      {/* Detail modal */}
      {detail && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setDetail(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{detail.order_number}</h3>
                  <p className="mt-0.5 text-sm text-gray-500">
                    Placed {formatDate(detail.created_at)}
                  </p>
                </div>
                <IconButton label="Close" onClick={() => setDetail(null)}>
                  <X className="h-4 w-4" />
                </IconButton>
              </div>

              <dl className="mt-6 space-y-3 text-sm">
                {[
                  ['Product', detail.product_name],
                  ['Customer', detail.customer_name ?? 'Unknown'],
                  ['Phone', detail.customer_phone ?? '—'],
                  ['Items', String(detail.items_count)],
                  ['Amount', `Rs. ${Number(detail.total_amount).toLocaleString()}`],
                  ['Payment', detail.payment_method],
                  ['Delivery', detail.delivery_address ?? '—'],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-6 border-b border-gray-100 pb-3 last:border-0"
                  >
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="text-right font-medium text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <button
                onClick={() => {
                  const target = detail;
                  setDetail(null);
                  startEdit(target);
                }}
                className="mt-6 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                Update status
              </button>
            </div>
          </div>
        </>
      )}

      {/* Status editor */}
      {editing && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setEditing(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900">Update order status</h3>
              <p className="mt-0.5 text-sm text-gray-500">{editing.order_number}</p>

              <div className="mt-5 space-y-2">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setDraftStatus(s)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      draftStatus === s
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {STATUS_META[s].icon}
                      {STATUS_META[s].label}
                    </span>
                    {draftStatus === s && <span className="text-emerald-600">✓</span>}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setEditing(null)}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveStatus}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminOrdersPage;
