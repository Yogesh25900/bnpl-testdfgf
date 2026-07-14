import React, { useState } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useNotificationsStore } from '@/store/notifications.store';
import { resolveMediaUrl } from '@/api/client';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import sajiloLogo from '@/assets/logo/sajilo-kista-logo.png';
import {
  LayoutDashboard,
  Wallet,
  Package,
  User,
  ShoppingBag,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronRight,
  Settings,
  LogOut as LogOutIcon,
  ChevronDown,
  ArrowDown,
  CreditCard,
  ClipboardList,
  TrendingUp,
  HelpCircle,
  Shield,
  MessageSquare,
} from 'lucide-react';

// ── Reusable nav link item ────────────────────────────────────────────────────
function NavLinkItem({ label, to, icon: Icon, endProp, sidebarCollapsed, onClose }: {
  label: string; to: string; icon: React.ElementType;
  endProp: boolean; sidebarCollapsed: boolean; onClose: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={endProp}
      onClick={onClose}
      title={sidebarCollapsed ? label : ''}
      className={({ isActive }) =>
        `group flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all duration-200 relative
        ${isActive ? 'bg-gradient-to-r from-emerald-500/20 to-sajilo-emerald/10 text-white border border-emerald-500/20' : 'text-white/50 hover:text-white hover:bg-white/5'}
        ${sidebarCollapsed ? 'justify-center' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !sidebarCollapsed && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-400 rounded-r-full" />
          )}
          <Icon size={18} className={`flex-shrink-0 transition-colors ${isActive ? 'text-emerald-400' : 'text-white/40 group-hover:text-white/70'}`} />
          {!sidebarCollapsed && (
            <>
              <span className="text-sm font-medium">{label}</span>
              {isActive && <ChevronRight size={14} className="ml-auto text-emerald-400 opacity-60" />}
            </>
          )}
        </>
      )}
    </NavLink>
  );
}

export const MainLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Loading and polling are owned by <SessionSync /> at the router root; this
  // layout only reads the shared store, so the bell and the Notifications page
  // can never disagree.
  const { notifications, unreadCount, markRead, markAllRead } = useNotificationsStore();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    logout();
    navigate('/login');
  };

  // Miller's Law: chunked into groups of ≤4 so no group exceeds working-memory limits.
  // Serial Position Effect: most-used items appear first within each group.
  // Law of Proximity: section labels visually bind related items together.
  const navGroups = [
    {
      label: 'Main',
      items: [
        { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
        { label: 'Shop',      to: '/shop',      icon: ShoppingBag },
        { label: 'Notifications', to: '/notifications', icon: Bell },
      ],
    },
    {
      label: 'Orders & Payments',
      items: [
        { label: 'My Orders',   to: '/my-orders',          icon: ClipboardList },
        { label: 'Payment Due', to: '/payment-due',         icon: CreditCard },
        { label: 'Transactions',to: '/transactions',        icon: TrendingUp },
      ],
    },
    {
      label: 'Wallet',
      items: [
        { label: 'Wallet',           to: '/wallet',              icon: Wallet },
        { label: 'Withdraw Balance', to: '/balance-withdrawal',  icon: ArrowDown },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'KYC Verification', to: '/kyc',     icon: Shield },
        { label: 'Help & Support',   to: '/support', icon: HelpCircle },
        { label: 'Profile',          to: '/profile', icon: User },
      ],
    },
  ];

  // Flat list for admin — 7 items, within Miller's Law limit
  const adminNavItems = [
    { label: 'Admin Dashboard', to: '/admin',            icon: LayoutDashboard, end: true },
    { label: 'Orders',          to: '/admin/orders',     icon: ClipboardList,   end: false },
    { label: 'Inventory',       to: '/admin/inventory',  icon: Package,         end: true },
    { label: 'Users',           to: '/admin/users',      icon: User,            end: false },
    { label: 'KYC',             to: '/admin/kyc',        icon: Shield,          end: false },
    { label: 'FAQs',            to: '/admin/faqs',       icon: HelpCircle,      end: false },
    { label: 'Feedback',        to: '/admin/feedback',   icon: MessageSquare,   end: false },
  ];

  // Flat fallback for the rest of the layout logic
  const navItems = navGroups.flatMap((g) => g.items);

  const effectiveNavItems = user?.role === 'admin' ? adminNavItems : navItems;

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'SK';

  // Kept in sync by <SessionSync />: fetched on login and page load, refreshed
  // on tab focus, and updated in place by top-ups, withdrawals and payments.
  const walletBalance = user?.wallet_balance ?? 0;

  return (
    // h-screen + overflow-hidden on root = only <main> scrolls
    <div className="h-screen overflow-hidden bg-[#f0f2f8] font-sans flex">

      {/* ── Mobile overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ══════════════════════════
          SIDEBAR
          • Mobile  : fixed, slides in/out
          • Desktop : static flex column, full height via flex stretch, collapsible
         ══════════════════════════ */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col
          bg-[#0f172a] text-white
          transition-all duration-300 ease-in-out
          lg:relative lg:inset-auto lg:translate-x-0 lg:flex-shrink-0 lg:h-screen lg:sticky lg:top-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-[240px]'}
          ${!sidebarCollapsed && 'w-[240px]'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/10 flex-shrink-0">
          <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center w-full' : ''}`}>
            <img src={sajiloLogo} alt="Sajilo Kishta icon" className="h-10 w-10 flex-shrink-0 object-contain" />
            {!sidebarCollapsed && (
              <div>
                <p className="text-base font-bold tracking-tight leading-none text-white">Sajilo Kishta</p>
                <p className="text-[10px] text-emerald-300 font-medium tracking-widest uppercase mt-0.5">Buy Now, Pay Later</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/50 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
          {!sidebarOpen && !sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:block text-white/50 hover:text-white transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>

        {/* User Card */}
        <div className={`mx-3 my-4 p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5 flex-shrink-0 ${sidebarCollapsed ? 'justify-center' : ''}`}>
          {resolveMediaUrl(user?.profile_photo_url) ? (
            <img
              src={resolveMediaUrl(user?.profile_photo_url)}
              alt={user?.full_name || ''}
              className="w-11 h-11 rounded-full object-cover flex-shrink-0 shadow-md"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
              {initials}
            </div>
          )}
          {!sidebarCollapsed && (
            <>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{user?.full_name || 'Guest'}</p>
                <p className="text-xs text-emerald-300 truncate">{user?.phone || '—'}</p>
              </div>
              <div className="ml-auto flex-shrink-0">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide
                    ${user?.kyc_status === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : user?.kyc_status === 'rejected'
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-yellow-500/20 text-yellow-300'
                    }`}
                >
                  {user?.kyc_status === 'verified'
                    ? 'KYC ✓'
                    : user?.kyc_status === 'rejected'
                    ? 'Rejected'
                    : user?.kyc_status === 'under_review'
                    ? 'Reviewing'
                    : 'Pending'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Nav links — min-h-0 lets flex shrink so logout stays pinned */}
        <nav className="flex-1 min-h-0 px-3 overflow-y-auto no-scrollbar space-y-1">
          {user?.role === 'admin' ? (
            // Admin: flat list (7 items — within Miller's Law)
            <>
              {!sidebarCollapsed && (
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 px-1">Menu</p>
              )}
              {adminNavItems.map(({ label, to, icon: Icon, end: endProp = false }) => (
                <NavLinkItem key={to} label={label} to={to} icon={Icon} endProp={endProp} sidebarCollapsed={sidebarCollapsed} onClose={() => setSidebarOpen(false)} />
              ))}
            </>
          ) : (
            // User: grouped nav — Miller's Law chunks (3-3-2-3), Law of Proximity section labels
            <>
              {navGroups.map((group, gi) => (
                <div key={group.label} className={gi > 0 ? 'mt-2 pt-2 border-t border-white/5' : ''}>
                  {!sidebarCollapsed && (
                    <p className="text-[9px] font-bold text-white/25 uppercase tracking-widest mb-1 px-1">
                      {group.label}
                    </p>
                  )}
                  {group.items.map(({ label, to, icon: Icon }) => (
                    <NavLinkItem key={to} label={label} to={to} icon={Icon} endProp={false} sidebarCollapsed={sidebarCollapsed} onClose={() => setSidebarOpen(false)} />
                  ))}
                </div>
              ))}
            </>
          )}
        </nav>

        {/* Logout — always at the bottom */}
          <div className="flex-shrink-0 px-3 pb-4 pt-3 border-t border-white/10">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            disabled={isLoggingOut}
            title={sidebarCollapsed ? 'Logout' : ''}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200 ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <LogOut size={18} className="flex-shrink-0" />
            {!sidebarCollapsed && (
              <span className="text-sm font-medium">{isLoggingOut ? 'Logging out…' : 'Logout'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* ══════════════════════════
          MAIN COLUMN
          • Header  : flex-shrink-0 (never scrolls)
          • Content : flex-1 + overflow-y-auto (scrolls)
         ══════════════════════════ */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Sticky header */}
        <header className="flex-shrink-0 bg-white/80 backdrop-blur-md border-b border-gray-200/80 shadow-sm z-20">
          <div className="flex items-center justify-between px-4 sm:px-6 h-16">

            {/* Left */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
              >
                <Menu size={20} />
              </button>
              <img src={sajiloLogo} alt="Sajilo Kishta" className="hidden sm:block h-8 object-contain" />
            </div>

            {/* Right */}
            <div className="flex items-center gap-2 sm:gap-3">

              {/* Wallet Balance */}
              <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1">
                <Wallet size={12} className="text-emerald-600" />
                <span className="text-xs font-bold text-emerald-700">
                  Rs. {walletBalance.toLocaleString()}
                </span>
              </div>

              {/* Notification bell with dropdown */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white border border-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    {/* Backdrop */}
                    <div className="fixed inset-0 z-40" onClick={() => setNotificationsOpen(false)} />
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
                      {/* Header */}
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
                          {unreadCount > 0 && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={() => markAllRead()}
                            className="text-[11px] text-emerald-600 hover:text-emerald-700 font-semibold"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      {/* Body */}
                      <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                        {notifications.length === 0 ? (
                          <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center text-gray-400">
                            <Bell size={28} className="text-gray-200" />
                            <p className="text-xs font-medium">No notifications yet</p>
                          </div>
                        ) : (
                          notifications.slice(0, 8).map(n => (
                            <button
                              key={n.id}
                              onClick={() => {
                                if (!n.is_read) markRead(n.id);
                                setNotificationsOpen(false);
                                navigate('/notifications');
                              }}
                              className={`w-full text-left p-4 transition hover:bg-gray-50 ${!n.is_read ? 'bg-blue-50/40' : ''}`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${!n.is_read ? 'bg-blue-500' : 'bg-gray-200'}`} />
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm font-semibold truncate ${!n.is_read ? 'text-gray-900' : 'text-gray-600'}`}>
                                    {n.title}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>
                                  <p className="text-[10px] text-gray-400 mt-1">
                                    {new Date(n.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>

                      {/* Footer */}
                      <div className="border-t border-gray-100 p-3 text-center">
                        <button
                          onClick={() => { setNotificationsOpen(false); navigate('/notifications'); }}
                          className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold"
                        >
                          View all notifications
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile dropdown */}
              <div className="relative">
                <button 
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  {resolveMediaUrl(user?.profile_photo_url) ? (
                    <img
                      src={resolveMediaUrl(user?.profile_photo_url)}
                      alt={user?.full_name || ''}
                      className="w-8 h-8 rounded-full object-cover shadow"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-sajilo-emerald flex items-center justify-center text-white font-bold text-xs cursor-pointer select-none shadow">
                      {initials}
                    </div>
                  )}
                  <ChevronDown size={14} className="text-gray-500" />
                </button>

                {/* Profile Dropdown Menu */}
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900">{user?.full_name || 'Guest'}</p>
                      <p className="text-xs text-gray-600 mt-1">{user?.email || 'No email'}</p>
                    </div>
                    <div className="py-2">
                      <NavLink
                        to="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        <User size={16} />
                        Profile
                      </NavLink>
                      <NavLink
                        to="/wallet"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        <Wallet size={16} />
                        Wallet
                      </NavLink>
                      <a
                        href="#"
                        className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        <Settings size={16} />
                        Settings
                      </a>
                    </div>
                    <div className="border-t border-gray-100 p-2">
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          setShowLogoutConfirm(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition rounded-lg"
                      >
                        <LogOutIcon size={16} />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8">
          {/* H1: Visibility of System Status — breadcrumb always shows current location */}
          <Breadcrumbs />
          <Outlet />
        </main>

      {/* ── Logout confirmation modal ── */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowLogoutConfirm(false)}
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-gray-900">Confirm Logout</h2>
            <p className="mt-1.5 text-sm text-gray-500">Are you sure you want to log out?</p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                {isLoggingOut ? 'Logging out…' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
};