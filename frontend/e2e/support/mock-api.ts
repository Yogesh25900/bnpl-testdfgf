import type { Page } from '@playwright/test';

/**
 * Test doubles for every API surface the pages touch. Nothing here hits a real
 * server: the tests are deterministic and cannot mutate the dev database.
 */

export const CUSTOMER = {
  id: 'user-1',
  phone: '+9779827712299',
  full_name: 'Nikita Thapa',
  email: 'nikita@gmail.com',
  role: 'customer',
  trust_score: 60,
  kyc_status: 'verified',
  onboarding_step: null,
  date_of_birth: '2000-05-07',
  gender: 'female',
  address_ward: '01',
  address_district: 'Siraha',
  profile_photo_url: null,
  wallet_balance: 1670.5,
};

export const ADMIN = {
  ...CUSTOMER,
  id: 'admin-1',
  full_name: 'Admin User',
  email: 'admin@sajilokishta.com',
  role: 'admin',
};

export const WALLET = {
  id: 'w1',
  user_id: 'user-1',
  balance: 1670.5,
  total_topup: 5000,
  total_spent: 3329.5,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const txn = (id: string, method: string, amount: number) => ({
  id,
  transaction_uuid: `uuid-${id}`,
  payment_method: method,
  amount,
  status: 'success',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

/** Only money moving in/out of the wallet. */
export const WALLET_TRANSACTIONS = [txn('t1', 'esewa', 2000), txn('t2', 'withdrawal', -500)];

/** Everything, including BNPL activity that must NOT appear on the Wallet page. */
export const ALL_TRANSACTIONS = [
  ...WALLET_TRANSACTIONS,
  txn('t3', 'installment', -1200),
  txn('t4', 'purchase', -3000),
];

export const NOTIFICATIONS = [
  {
    id: 'n1',
    user_id: 'user-1',
    type: 'order',
    title: 'Order Delivered',
    body: 'Your Samsung Galaxy A14 has been delivered.',
    is_read: false,
    data: null,
    created_at: new Date().toISOString(),
  },
  {
    id: 'n2',
    user_id: 'user-1',
    type: 'kyc',
    title: 'KYC Verified',
    body: 'Your identity has been verified.',
    is_read: true,
    data: null,
    created_at: new Date().toISOString(),
  },
];

export const ADMIN_USERS = [
  {
    id: 'user-1',
    phone: '+9779827712299',
    full_name: 'Nikita Thapa',
    email: 'nikita@gmail.com',
    role: 'customer',
    kyc_status: 'verified',
    trust_score: 60,
    is_active: true,
    profile_photo_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-2',
    phone: '+9779800000010',
    full_name: 'Ram Bahadur',
    email: null,
    role: 'customer',
    kyc_status: 'pending',
    trust_score: 10,
    is_active: true,
    profile_photo_url: null,
    created_at: new Date().toISOString(),
  },
];

export const ADMIN_ORDERS = [
  {
    id: 'o1',
    order_number: 'ORD-1001',
    product_name: 'iPhone 15 Pro',
    product_id: 'p1',
    product_image_url: null,
    product_category: 'Smartphone',
    product_vendor: 'Apple',
    product_sku: 'IP15P',
    user_id: 'user-1',
    customer_name: 'Nikita Thapa',
    customer_phone: '+9779827712299',
    customer_photo_url: null,
    total_amount: 185000,
    status: 'processing',
    items_count: 1,
    payment_method: 'installment',
    delivery_address: 'Siraha',
    created_at: new Date().toISOString(),
  },
];

export const KYC_APPLICATIONS = [
  {
    id: 'k1',
    application_number: 'KYC-1001',
    user_id: 'user-1',
    full_name: 'Nikita Thapa',
    date_of_birth: '2000-05-07',
    address_line_1: 'Lahan',
    address_line_2: null,
    ward: '01',
    district: 'Siraha',
    province: 'Madhesh',
    country: 'Nepal',
    id_type: 'citizenship',
    id_number: '123-456',
    id_issued_at: '2026-04-30',
    id_expires_at: '2031-06-17',
    status: 'under_review',
    rejection_reason: null,
    reviewed_by: null,
    reviewed_at: null,
    submitted_at: new Date().toISOString(),
    documents: [],
  },
];

const json = (body: unknown, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

/**
 * Intercept every API call. Specific routes are matched first; anything left
 * over gets an empty envelope so a page can never hang on an unmocked request.
 */
export async function mockApi(page: Page, overrides: Record<string, unknown> = {}) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/v1', '');
    const method = route.request().method();

    // Per-test overrides win, keyed as "METHOD /path".
    const key = `${method} ${path}`;
    if (key in overrides) {
      return route.fulfill(json(overrides[key]));
    }

    if (path === '/users/me' && method === 'GET') {
      return route.fulfill(json({ data: overrides.__user ?? CUSTOMER }));
    }
    if (path === '/users/me' && method === 'PUT') {
      const body = route.request().postDataJSON() ?? {};
      return route.fulfill(json({ data: { ...CUSTOMER, ...body } }));
    }
    if (path === '/wallet/balance') {
      return route.fulfill(json({ data: { ...WALLET, balance: overrides.__balance ?? WALLET.balance } }));
    }
    if (path === '/wallet/transactions') {
      // Honour the scope the client asked for, so a test can prove the Wallet
      // page requests wallet-only rows.
      const scope = url.searchParams.get('scope');
      const rows = scope === 'wallet' ? WALLET_TRANSACTIONS : ALL_TRANSACTIONS;
      return route.fulfill(json({ data: rows, total: rows.length, limit: 20, offset: 0 }));
    }
    if (path === '/wallet/withdrawals') {
      return route.fulfill(json({ data: [], total: 0, limit: 20, offset: 0 }));
    }
    if (path === '/notifications' && method === 'GET') {
      const items = (overrides.__notifications as unknown[]) ?? NOTIFICATIONS;
      return route.fulfill(
        json({ data: items, total: items.length, unread_count: 1, limit: 50, offset: 0 }),
      );
    }
    if (path === '/notifications/unread-count') {
      return route.fulfill(json({ count: 1 }));
    }
    if (path.startsWith('/notifications')) {
      return route.fulfill(json({ success: true }));
    }
    if (path === '/admin/users' && method === 'GET') {
      return route.fulfill(json({ data: ADMIN_USERS, total: ADMIN_USERS.length }));
    }
    if (path === '/admin/users' && method === 'POST') {
      const body = route.request().postDataJSON() ?? {};
      return route.fulfill(
        json({ data: { ...ADMIN_USERS[0], ...body, id: 'new-user' }, otp_sent: true }, 201),
      );
    }
    if (path === '/admin/orders') {
      return route.fulfill(json({ data: ADMIN_ORDERS, total: ADMIN_ORDERS.length }));
    }
    if (path === '/admin/kyc') {
      return route.fulfill(json({ data: KYC_APPLICATIONS, total: KYC_APPLICATIONS.length }));
    }
    if (path === '/users/me/kyc') {
      return route.fulfill(json({ data: { user: CUSTOMER, current_application: null } }));
    }
    if (path === '/inventory') {
      return route.fulfill(json({ data: [], total: 0 }));
    }

    // Catch-all: an empty, well-formed envelope.
    return route.fulfill(json({ data: [], total: 0 }));
  });
}

/** Seed zustand's persisted auth state so the app boots already signed in. */
export async function loginAs(page: Page, user: typeof CUSTOMER | typeof ADMIN) {
  await page.addInitScript((u) => {
    window.localStorage.setItem(
      'auth-storage',
      JSON.stringify({
        state: {
          user: u,
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
          isAuthenticated: true,
          hasHydrated: true,
        },
        version: 0,
      }),
    );
    window.localStorage.setItem('access_token', 'test-access-token');
  }, user);
}
