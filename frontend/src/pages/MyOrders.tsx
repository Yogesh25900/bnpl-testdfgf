import React, { useEffect, useMemo, useState } from 'react';
import { ShoppingBag, MapPin, Clock, CheckCircle2, AlertCircle, Eye, RefreshCw } from 'lucide-react';
import { ordersApi, OrderItem, OrderStatus } from '@/api/orders.api';

type FilterStatus = 'all' | OrderStatus;

const statusLabelMap: Record<OrderStatus, string> = {
  processing: 'Processing',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const MyOrdersPage: React.FC = () => {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await ordersApi.getMyOrders({ limit: 100, offset: 0 });
      const payload = response as unknown as { data: OrderItem[] | { data: OrderItem[] } };
      setOrders(Array.isArray(payload.data) ? payload.data : payload.data.data);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        return;
      }

      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error?.message ||
        'Failed to load orders. Please try again.';
      setError(message);
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    if (filterStatus === 'all') {
      return orders;
    }

    return orders.filter((order) => order.status === filterStatus);
  }, [filterStatus, orders]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      processing: orders.filter((o) => o.status === 'processing').length,
      in_transit: orders.filter((o) => o.status === 'in_transit').length,
      delivered: orders.filter((o) => o.status === 'delivered').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    }),
    [orders],
  );

  const getStatusBadge = (status: OrderStatus) => {
    const baseStyles = 'px-3 py-1 rounded-full text-sm font-medium inline-flex items-center gap-1';

    switch (status) {
      case 'delivered':
        return (
          <span className={`${baseStyles} bg-green-100 text-green-800`}>
            <CheckCircle2 className="w-4 h-4" />
            {statusLabelMap[status]}
          </span>
        );
      case 'in_transit':
        return (
          <span className={`${baseStyles} bg-blue-100 text-blue-800`}>
            <Clock className="w-4 h-4" />
            {statusLabelMap[status]}
          </span>
        );
      case 'processing':
        return (
          <span className={`${baseStyles} bg-yellow-100 text-yellow-800`}>
            <Clock className="w-4 h-4" />
            {statusLabelMap[status]}
          </span>
        );
      case 'cancelled':
        return (
          <span className={`${baseStyles} bg-red-100 text-red-800`}>
            <AlertCircle className="w-4 h-4" />
            {statusLabelMap[status]}
          </span>
        );
      default:
        return <span className={`${baseStyles} bg-gray-100 text-gray-800`}>{status}</span>;
    }
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'delivered':
        return 'border-l-green-500';
      case 'in_transit':
        return 'border-l-blue-500';
      case 'processing':
        return 'border-l-yellow-500';
      case 'cancelled':
        return 'border-l-red-500';
      default:
        return 'border-l-gray-500';
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) {
      return 'Not available';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleDateString('en-NP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const tabs: Array<{ value: FilterStatus; label: string; count: number }> = [
    { value: 'all', label: 'All Orders', count: counts.all },
    { value: 'processing', label: 'Processing', count: counts.processing },
    { value: 'in_transit', label: 'In Transit', count: counts.in_transit },
    { value: 'delivered', label: 'Delivered', count: counts.delivered },
    { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <ShoppingBag className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
          </div>
          <p className="text-gray-600">Track and manage your orders</p>
        </div>

        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilterStatus(tab.value)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filterStatus === tab.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
            <button
              onClick={loadOrders}
              disabled={isLoading}
              className="ml-auto px-4 py-2 rounded-lg font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-60 inline-flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-700 text-lg">Loading your orders...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <p className="text-red-700 text-lg font-semibold">Unable to load orders</p>
            <p className="text-gray-600 text-sm mt-2">{error}</p>
            <button
              onClick={loadOrders}
              className="mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Try Again
            </button>
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className={`bg-white rounded-lg shadow hover:shadow-md transition border-l-4 ${getStatusColor(order.status)}`}
              >
                <div className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{order.product_name}</h3>
                      <p className="text-sm text-gray-600">Order ID: {order.order_number}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">
                        Rs. {Number(order.total_amount).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-600 uppercase">{order.payment_method}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 pb-4 border-b border-gray-200">
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">ORDER DATE</p>
                      <p className="text-sm text-gray-900">{formatDate(order.created_at)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">STATUS</p>
                      {getStatusBadge(order.status)}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">DELIVERY DATE</p>
                      <p className="text-sm text-gray-900">{formatDate(order.delivery_date)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">DELIVERY ADDRESS</p>
                      <div className="flex items-start gap-1">
                        <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-gray-900">{order.delivery_address || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-500 rounded-lg font-medium cursor-not-allowed">
                      <Eye className="w-4 h-4" />
                      Details Coming Soon
                    </button>
                    <span className="px-4 py-2 bg-gray-50 text-gray-600 rounded-lg text-sm">
                      Items: {order.items_count}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">No orders right now.</p>
            <p className="text-gray-500 text-sm">Once you place an order, it will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
};
