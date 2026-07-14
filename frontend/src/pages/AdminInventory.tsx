import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CreditCard,
  Download,
  Eye,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { InventoryItem, InventoryStatus, inventoryApi } from '@/api/inventory.api';
import { getInventoryImage } from '@/utils/product-media';
import { appToast } from '@/components/AppToast';
import { useBreadcrumbs } from '@/context/BreadcrumbContext';
import {
  Avatar,
  Badge,
  EmptyRow,
  IconButton,
  PageHeader,
  Pagination,
  StatCard,
  Td,
  Th,
  cardClass,
  formatNpr,
  inputClass,
} from '@/components/admin/AdminUI';

const PAGE_SIZE = 10;

const STATUS_TONE: Record<InventoryStatus, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  draft: 'border-gray-200 bg-gray-50 text-gray-600',
  out_of_stock: 'border-red-200 bg-red-50 text-red-700',
  archived: 'border-amber-200 bg-amber-50 text-amber-700',
};

const STATUS_LABEL: Record<InventoryStatus, string> = {
  active: 'Active',
  draft: 'Draft',
  out_of_stock: 'Out of stock',
  archived: 'Archived',
};

export const AdminInventoryPage: React.FC = () => {
  useBreadcrumbs([{ label: 'Admin', to: '/admin' }, { label: 'Inventory' }]);
  const navigate = useNavigate();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | InventoryStatus>('');
  const [category, setCategory] = useState('');
  const [vendor, setVendor] = useState('');

  const [preview, setPreview] = useState<InventoryItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.list({ limit: 200 });
      setItems(res.data);
    } catch (error) {
      appToast.apiError(error, 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter(Boolean))).sort(),
    [items],
  );
  const vendors = useMemo(
    () => Array.from(new Set(items.map((i) => i.vendor).filter(Boolean))).sort(),
    [items],
  );

  const stats = useMemo(
    () => ({
      totalItems: items.length,
      totalQuantity: items.reduce((sum, i) => sum + Number(i.quantity || 0), 0),
      totalValue: items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 0), 0),
      outOfStock: items.filter((i) => i.status === 'out_of_stock' || i.quantity === 0).length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((i) => {
      const matchesTerm =
        !term ||
        i.name.toLowerCase().includes(term) ||
        i.sku.toLowerCase().includes(term) ||
        i.vendor.toLowerCase().includes(term);
      return (
        matchesTerm &&
        (!status || i.status === status) &&
        (!category || i.category === category) &&
        (!vendor || i.vendor === vendor)
      );
    });
  }, [items, search, status, category, vendor]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleDelete = async (item: InventoryItem) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;

    try {
      await inventoryApi.remove(item.id);
      appToast.success(`${item.name} deleted.`);
      await load();
    } catch (error) {
      appToast.apiError(error, 'Failed to delete the item');
    }
  };

  const handleExport = () => {
    const header = ['Name', 'SKU', 'Vendor', 'Category', 'Price', 'Quantity', 'Status'];
    const body = visible.map((i) => [
      i.name,
      i.sku,
      i.vendor,
      i.category,
      i.price,
      i.quantity,
      i.status,
    ]);

    const csv = [header, ...body]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    appToast.success(`Exported ${visible.length} items.`);
  };

  return (
    <div className="space-y-5 py-6">
      <PageHeader
        title="Inventory Management"
        subtitle="Manage products, stock levels, and EMI plans."
        actions={
          <>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={() => navigate('/admin/inventory/new')}
              className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              Add Inventory
            </button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Items"
          value={stats.totalItems}
          icon={<Package className="h-5 w-5" />}
          iconTone="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Total Quantity"
          value={stats.totalQuantity.toLocaleString()}
          icon={<Layers className="h-5 w-5" />}
          iconTone="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Total Value"
          value={formatNpr(stats.totalValue)}
          icon={<CreditCard className="h-5 w-5" />}
          iconTone="bg-purple-50 text-purple-600"
        />
        <StatCard
          label="Out of Stock"
          value={stats.outOfStock}
          valueTone="text-red-600"
          icon={<AlertCircle className="h-5 w-5" />}
          iconTone="bg-red-50 text-red-600"
        />
      </div>

      {/* Filters */}
      <div className={`${cardClass} p-6`}>
        <h2 className="text-base font-bold text-gray-900">Filters</h2>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, SKU..."
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as '' | InventoryStatus);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Status</option>
              {(Object.keys(STATUS_LABEL) as InventoryStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Vendor
            </label>
            <select
              value={vendor}
              onChange={(e) => {
                setVendor(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Vendors</option>
              {vendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={cardClass}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[62rem]">
            <thead className="border-b border-gray-100 bg-gray-50/60">
              <tr>
                <Th>Product</Th>
                <Th>Vendor</Th>
                <Th>Category</Th>
                <Th>Price</Th>
                <Th>Qty</Th>
                <Th>EMI Plans</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {rows.map((item) => (
                <tr key={item.id} className="transition hover:bg-gray-50">
                  <Td>
                    <span className="flex items-center gap-3">
                      <img
                        src={getInventoryImage(item)}
                        alt=""
                        className="h-10 w-10 flex-shrink-0 rounded-lg object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-gray-900">
                          {item.name}
                        </span>
                        <span className="block truncate text-xs uppercase text-gray-400">
                          {item.sku}
                        </span>
                      </span>
                    </span>
                  </Td>

                  <Td className="text-sm text-gray-700">{item.vendor}</Td>

                  <Td>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                      {item.category}
                    </span>
                  </Td>

                  <Td className="font-bold text-gray-900">{formatNpr(item.price)}</Td>

                  <Td>
                    <span
                      className={`inline-flex min-w-[2rem] justify-center rounded-md px-2 py-1 text-xs font-semibold ${
                        item.quantity === 0
                          ? 'bg-red-50 text-red-600'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.quantity}
                    </span>
                  </Td>

                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {item.emiPlans?.length ? (
                        item.emiPlans.map((p) => (
                          <span
                            key={p.termMonths}
                            className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700"
                          >
                            {p.termMonths}m @ {p.interestRate}%
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </span>
                  </Td>

                  <Td>
                    <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
                  </Td>

                  <Td>
                    <span className="flex items-center justify-end gap-1">
                      <IconButton label="Preview" onClick={() => setPreview(item)}>
                        <Eye className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="Edit"
                        onClick={() => navigate(`/admin/inventory/${item.id}/edit`)}
                      >
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="Delete"
                        tone="hover:bg-red-50 hover:text-red-600"
                        onClick={() => handleDelete(item)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </span>
                  </Td>
                </tr>
              ))}

              {!loading && rows.length === 0 && (
                <EmptyRow colSpan={8} message="No products match your filters." />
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
              ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(
                  currentPage * PAGE_SIZE,
                  visible.length,
                )} of ${visible.length} items`
              : undefined
          }
        />
      </div>

      {/* Preview modal */}
      {preview && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setPreview(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <img
                src={getInventoryImage(preview)}
                alt=""
                className="h-44 w-full rounded-xl object-cover"
              />

              <h3 className="mt-5 text-lg font-bold text-gray-900">{preview.name}</h3>
              <p className="text-xs uppercase text-gray-400">{preview.sku}</p>

              <dl className="mt-5 space-y-3 text-sm">
                {[
                  ['Vendor', preview.vendor],
                  ['Category', preview.category],
                  ['Price', formatNpr(preview.price)],
                  ['Quantity', String(preview.quantity)],
                  ['Status', STATUS_LABEL[preview.status]],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between border-b border-gray-100 pb-3 last:border-0"
                  >
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="font-medium text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>

              {preview.features?.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Features
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {preview.features.map((f) => (
                      <span
                        key={f}
                        className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => setPreview(null)}
                className="mt-6 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminInventoryPage;
