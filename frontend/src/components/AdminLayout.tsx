import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  FileCheck,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  ShieldCheck,
  User,
  Users,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationsStore } from '@/store/notifications.store';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import logo from '@/assets/logo/sajilo-kista-logo.png';

const NAV_ITEMS = [
  { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Box },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/kyc', label: 'KYC', icon: FileCheck },
  { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/profile', label: 'My Profile', icon: User },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Balance and unread count are fetched and kept fresh by <SessionSync /> at
  // the router root; this layout just reads the shared stores.
  const walletBalance = useAuthStore((state) => state.user?.wallet_balance);
  const unreadCount = useNotificationsStore((state) => state.unreadCount);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initial = (user?.full_name || 'A').charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#f0f2f8] font-sans">
      {/* ---------------------------------------------------------------- */}
      {/* Sidebar                                                          */}
      {/* ---------------------------------------------------------------- */}
      <aside className="sticky top-0 flex h-screen w-72 flex-shrink-0 flex-col bg-[#0F172A]">
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <img src={logo} alt="" className="h-10 w-10 rounded-xl object-contain" />
          <div className="leading-tight">
            <p className="text-lg font-bold text-white">Sajilo Kishta</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
              Buy Now, Pay Later
            </p>
          </div>
        </div>

        {/* Signed-in admin */}
        <div className="px-4 pt-5">
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-base font-bold text-white">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user?.full_name || 'Administrator'}
              </p>
              <p className="truncate text-xs text-gray-400">{user?.phone || '—'}</p>
            </div>
            <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
              KYC
              <ShieldCheck className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-6 flex-1 overflow-y-auto px-4 pb-4">
          <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
            Menu
          </p>

          <div className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span className="flex-1">{label}</span>
                    {isActive && <ChevronRight className="h-4 w-4" />}
                    {isActive && (
                      <span className="absolute inset-y-1 right-0 w-1 rounded-full bg-emerald-400" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Logout */}
        <div className="border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* ---------------------------------------------------------------- */}
      {/* Main column                                                      */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-8 py-4">
          <p className="text-lg font-bold text-gray-900">Sajilo Kishta</p>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
              <WalletIcon className="h-4 w-4" />
              Rs. {Number(walletBalance ?? 0).toLocaleString()}
            </span>

            <NavLink
              to="/admin/notifications"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
              className="relative text-gray-500 transition hover:text-gray-900"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>

            <NavLink to="/admin/profile" className="flex items-center gap-1.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">
                {initial}
              </span>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </NavLink>
          </div>
        </header>

        <main className="flex-1 px-8 pb-10">
          <div className="mx-auto max-w-7xl">
            <div className="pt-6">
              <Breadcrumbs />
            </div>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
