import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Download,
  Search,
  Package,
} from 'lucide-react';

type InventoryStatus = 'active' | 'draft' | 'out_of_stock' | 'archived';

type EmiPlan = {
  termMonths: 3 | 6 | 9 | 12;
  interestRate: number;
};

type InventoryItem = {
  id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  status: InventoryStatus;
  vendor: string;
  category: string;
  emiPlans: EmiPlan[];
  features: string[];
  updatedAt: string;
};

// Static inventory data
const STATIC_INVENTORY: InventoryItem[] = [
  {
    id: '1',
    name: 'iPhone 15 Pro',
    sku: 'IPHONE-15-PRO',
    price: 149999,
    quantity: 15,
    status: 'active',
    vendor: 'Apple',
    category: 'Electronics',
    emiPlans: [
      { termMonths: 3, interestRate: 2.5 },
      { termMonths: 6, interestRate: 4.5 },
      { termMonths: 12, interestRate: 8 },
    ],
    features: ['A17 Pro Chip', '6.1" Super Retina', '48MP Camera', '5G'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'MacBook Air M3',
    sku: 'MACBOOK-AIR-M3',
    price: 249999,
    quantity: 8,
    status: 'active',
    vendor: 'Apple',
    category: 'Laptops',
    emiPlans: [
      { termMonths: 6, interestRate: 4.5 },
      { termMonths: 12, interestRate: 8 },
    ],
    features: ['M3 Chip', '8GB RAM', '256GB SSD', '13.6" Display'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'Samsung 65" QN90D',
    sku: 'SAMSUNG-TV-65',
    price: 199999,
    quantity: 5,
    status: 'active',
    vendor: 'Samsung',
    category: 'Electronics',
    emiPlans: [
      { termMonths: 3, interestRate: 2.5 },
      { termMonths: 6, interestRate: 4.5 },
      { termMonths: 12, interestRate: 8 },
    ],
    features: ['4K Resolution', '144Hz', 'OLED', 'Smart TV'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: '4',
    name: 'Sony WH-1000XM5',
    sku: 'SONY-HEADPHONES',
    price: 45000,
    quantity: 0,
    status: 'out_of_stock',
    vendor: 'Sony',
    category: 'Audio',
    emiPlans: [
      { termMonths: 3, interestRate: 2.5 },
      { termMonths: 6, interestRate: 4.5 },
    ],
    features: ['Noise Cancelling', '30hr Battery', 'Wireless', 'Premium Sound'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: '5',
    name: 'iPad Pro 12.9"',
    sku: 'IPAD-PRO-12',
    price: 129999,
    quantity: 12,
    status: 'active',
    vendor: 'Apple',
    category: 'Tablets',
    emiPlans: [
      { termMonths: 3, interestRate: 2.5 },
      { termMonths: 6, interestRate: 4.5 },
      { termMonths: 12, interestRate: 8 },
    ],
    features: ['M2 Chip', 'ProMotion 120Hz', 'Pencil Support', '8GB RAM'],
    updatedAt: new Date().toISOString(),
  },
];

const statusLabels: Record<InventoryStatus, string> = {
  active: 'Active',
  draft: 'Draft',
  out_of_stock: 'Out of Stock',
  archived: 'Archived',
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value);

const getStatusColor = (status: InventoryStatus) => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'draft':
      return 'bg-blue-100 text-blue-800';
    case 'out_of_stock':
      return 'bg-red-100 text-red-800';
    case 'archived':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const InventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [items] = useState<InventoryItem[]>(STATIC_INVENTORY);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [vendorFilter, setVendorFilter] = useState<string>('all');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(items.map((item) => item.category)))],
    [items]
  );

  const vendors = useMemo(
    () => ['all', ...Array.from(new Set(items.map((item) => item.vendor)))],
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = [item.name, item.sku, item.vendor, item.category]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesVendor = vendorFilter === 'all' || item.vendor === vendorFilter;
      return matchesSearch && matchesStatus && matchesCategory && matchesVendor;
    });
  }, [items, search, statusFilter, categoryFilter, vendorFilter]);

  const stats = useMemo(() => {
    const totalItems = filteredItems.length;
    const totalValue = filteredItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalQuantity = filteredItems.reduce((sum, item) => sum + item.quantity, 0);
    const outOfStock = filteredItems.filter((item) => item.quantity === 0).length;

    return { totalItems, totalValue, totalQuantity, outOfStock };
  }, [filteredItems]);

  const handleExportCsv = () => {
    const headers = ['SKU', 'Name', 'Price', 'Quantity', 'Status', 'Vendor', 'Category', 'EMI Terms'];
    const rows = filteredItems.map((item) => [
      item.sku,
      item.name,
      item.price,
      item.quantity,
      item.status,
      item.vendor,
      item.category,
      item.emiPlans.map((p) => `${p.termMonths}m`).join(','),
    ]);

    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Package className="text-blue-600" size={32} />
            <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/add-inventory')}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
            >
              <Plus size={20} />
              Add New Inventory
            </button>
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              <Download size={20} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-medium">Total Items</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalItems}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-medium">Total Quantity</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalQuantity}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-medium">Total Value</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">NPR {formatCurrency(stats.totalValue)}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-medium">Out of Stock</p>
            <p className={`text-3xl font-bold mt-2 ${stats.outOfStock > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {stats.outOfStock}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, SKU..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as InventoryStatus | 'all')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="out_of_stock">Out of Stock</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Vendor</label>
              <select
                value={vendorFilter}
                onChange={(e) => setVendorFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {vendors.map((vendor) => (
                  <option key={vendor} value={vendor}>
                    {vendor === 'all' ? 'All Vendors' : vendor}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Info Banner */}
    

        {/* Items Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">SKU</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Product Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Vendor</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Category</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Price</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Quantity</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">EMI Plans</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <Package className="mx-auto text-gray-300 mb-4" size={48} />
                      <p className="text-gray-500">No items found matching your filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-mono text-gray-600">{item.sku}</td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{item.name}</p>
                          {item.features.length > 0 && (
                            <p className="text-xs text-gray-500 mt-1">{item.features.join(', ')}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{item.vendor}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{item.category}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-right">
                        NPR {formatCurrency(item.price)}
                      </td>
                      <td className="px-6 py-4 text-sm text-center">
                        <span
                          className={`px-3 py-1 rounded-full font-medium ${
                            item.quantity === 0
                              ? 'bg-red-100 text-red-700'
                              : item.quantity < 5
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {item.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex flex-wrap gap-1">
                          {item.emiPlans.map((plan) => (
                            <span
                              key={plan.termMonths}
                              className="px-2 py-1 rounded bg-indigo-50 text-indigo-600 text-xs font-medium"
                            >
                              {plan.termMonths}m @ {plan.interestRate}%
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(item.status)}`}>
                          {statusLabels[item.status]}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
    