import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/Login';
import { RegisterPage } from './pages/Register';
import { DashboardPage } from './pages/Dashboard';
import { InventoryPage } from './pages/Inventory';
import { AddInventoryPage } from './pages/AddInventory';
import { ProfilePage } from './pages/Profile';
import { WalletPage } from './pages/Wallet';
import { ShopPage } from './pages/Shop';
import { ShowProductPage } from './pages/ShowProduct';
import { OrderConfirmationPage } from './pages/OrderConfirmation';
import { PaymentSuccessPage } from './pages/PaymentSuccess';
import { PaymentFailedPage } from './pages/PaymentFailed';
import { NotFoundPage } from './pages/NotFound';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/MainLayout';
// import { LandingPage } from './pages/Landing';
import { BalanceWithdrawalPage } from './pages/BalanceWithdrawal';
import { MyOrdersPage } from './pages/MyOrders';
import { PaymentDuePage } from './pages/PaymentDue';
import { TransactionHistoryPage } from './pages/TransactionHistory';
import { NotificationsPage } from './pages/Notifications';
import { SupportPage } from './pages/Support';
import { KYCVerificationPage } from './pages/KYCVerification';
import { AdminKycReviewPage } from './pages/AdminKycReview';
import { AdminDashboardPage } from './pages/AdminDashboard';
import { AdminOrdersPage } from './pages/AdminOrders';
import { AdminUsersPage } from './pages/AdminUsers';
import { AdminInventoryPage } from './pages/AdminInventory';
import { AdminFaqsPage } from './pages/AdminFaqs';
import { AdminFeedbackPage } from './pages/AdminFeedback';
import { AdminNotificationsPage } from './pages/AdminNotifications';
import { AdminProfilePage } from './pages/AdminProfile';
import AdminLayout from './components/AdminLayout';
import LandingPage from './pages/LandingPage';
import { AppToast } from './components/AppToast';
import { SessionSync } from './components/SessionSync';
import { BreadcrumbProvider } from './context/BreadcrumbContext';
import { useAuthStore } from './store/auth.store';

const HomeRedirect: React.FC = () => {
  const { hasHydrated, isAuthenticated, user } = useAuthStore();

  if (!hasHydrated) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} replace />;
};

function App() {
  return (
    <Router>
      {/* Both MainLayout and AdminLayout render <Breadcrumbs />, so the
          provider has to sit above the whole route tree. */}
      <BreadcrumbProvider>
        {/* Single owner of wallet-balance sync and notification polling for the
            whole app, so no layout or page duplicates those requests. */}
        <SessionSync />

        <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/home" element={<HomeRedirect />} />

        {/* Payment callback routes (public) */}
        <Route path="/wallet/payment-success" element={<PaymentSuccessPage />} />
        <Route path="/wallet/payment-failed" element={<PaymentFailedPage />} />

        {/* Protected user routes (non-admin only) */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['customer', 'vendor']} redirectTo="/admin">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/balance-withdrawal" element={<BalanceWithdrawalPage />} />
          <Route path="/my-orders" element={<MyOrdersPage />} />
          <Route path="/payment-due" element={<PaymentDuePage />} />
          <Route path="/transactions" element={<TransactionHistoryPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/kyc" element={<KYCVerificationPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/add-inventory" element={<AddInventoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:id" element={<ShowProductPage />} />
          <Route path="/order/confirmation" element={<OrderConfirmationPage />} />
        </Route>

        {/* Protected admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/dashboard">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="inventory/new" element={<AddInventoryPage />} />
          <Route path="inventory/:id/edit" element={<AddInventoryPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="kyc" element={<AdminKycReviewPage />} />
          <Route path="faqs" element={<AdminFaqsPage />} />
          <Route path="feedback" element={<AdminFeedbackPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
        </Route>

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BreadcrumbProvider>

      <AppToast />
    </Router>
  );
}

export default App;