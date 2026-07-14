import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, RefreshCw, AlertCircle } from 'lucide-react';
import { inventoryApi, InventoryItem } from '@/api/inventory.api';
import { getInventoryImage } from '@/utils/product-media';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(value);

export const ShopPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadItems = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await inventoryApi.list({ status: 'active', limit: 100, offset: 0 });
      setItems(response.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load shop items.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(items.map((item) => item.category)))],
    [items],
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = [item.name, item.sku, item.vendor, item.category]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sajilo-canvas">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Shop</h1>
              <p className="text-sm text-gray-400">Browse live inventory items available for checkout.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={loadItems}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh
              </button>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search items"
                  className="pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-2xl border border-red-200 p-6 text-red-700 flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Unable to load inventory</p>
              <p className="text-sm text-red-600 mt-1">{error}</p>
            </div>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-600">
            Loading available products...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.length === 0 ? (
              <div className="col-span-full text-center text-sm text-gray-500 bg-white rounded-2xl border border-gray-100 p-8">
                No items found matching your search.
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                  <div className="relative w-full h-48 bg-gray-100 overflow-hidden">
                    <img
                      src={getInventoryImage(item)}
                      alt={item.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 right-3 bg-white rounded-full px-3 py-1">
                      <span className="text-xs font-semibold text-emerald-600">{item.quantity} left</span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-gray-400">{item.category}</p>
                      <span className="px-2 py-1 rounded-full bg-gray-100 text-xs font-semibold text-gray-600">{item.vendor}</span>
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">{item.name}</h2>
                    <p className="text-sm text-gray-500 mt-1">{item.sku}</p>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-3">Rs. {formatCurrency(item.price)}</p>

                    <div className="flex flex-wrap gap-2 mt-3 mb-4">
                      {(item.emiPlans || []).length === 0 ? (
                        <span className="text-xs text-gray-400">No EMI options</span>
                      ) : (
                        (item.emiPlans || []).map((plan) => (
                          <span
                            key={plan.termMonths}
                            className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold"
                          >
                            {plan.termMonths}m @ {plan.interestRate}%
                          </span>
                        ))
                      )}
                    </div>

                    <button
                      onClick={() => navigate(`/shop/${item.id}`)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                    >
                      <ShoppingCart size={16} />
                      Buy Now
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};