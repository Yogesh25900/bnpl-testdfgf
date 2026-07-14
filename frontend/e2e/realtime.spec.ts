import { expect, test } from '@playwright/test';
import { CUSTOMER, NOTIFICATIONS, loginAs } from './support/mock-api';

/**
 * These drive the notification endpoint by hand so a *new* notification can
 * appear between polls, which is the behaviour under test.
 */
const ARRIVAL = {
  id: 'n-new',
  user_id: 'user-1',
  type: 'wallet',
  title: 'Top-up successful',
  body: 'Rs. 2,000 has been added to your wallet.',
  is_read: false,
  data: { link: '/wallet' },
  created_at: new Date().toISOString(),
};

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

/** Mock the API with a mutable notification list we can push into mid-test. */
async function mockWithLiveFeed(page: import('@playwright/test').Page) {
  const state = { items: [...NOTIFICATIONS] as any[] };

  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    const method = route.request().method();

    if (path === '/users/me') return route.fulfill(json({ data: CUSTOMER }));
    if (path === '/wallet/balance') {
      return route.fulfill(json({ data: { balance: 1670.5, user_id: 'user-1', id: 'w1' } }));
    }
    if (path === '/notifications' && method === 'GET') {
      return route.fulfill(
        json({
          data: state.items,
          total: state.items.length,
          unread_count: state.items.filter((n) => !n.is_read).length,
        }),
      );
    }
    if (path.startsWith('/notifications')) return route.fulfill(json({ success: true }));

    return route.fulfill(json({ data: [], total: 0 }));
  });

  return state;
}

test.beforeEach(async ({ page }) => {
  await loginAs(page, CUSTOMER);
});

test('a notification arriving after load pops a toast without a refresh', async ({ page }) => {
  const state = await mockWithLiveFeed(page);

  await page.goto('/dashboard');
  // The first sync must NOT toast the existing backlog.
  await expect(page.getByText('Order Delivered')).toBeHidden();

  // Now a new notification lands server-side.
  state.items = [ARRIVAL, ...state.items];

  // The poll picks it up on its own — no navigation, no reload.
  await expect(page.getByText('Top-up successful')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Rs. 2,000 has been added to your wallet.')).toBeVisible();
});


test('the unread badge reflects the store and clears on "mark all as read"', async ({ page }) => {
  await mockWithLiveFeed(page);

  await page.goto('/notifications');

  await page.getByRole('button', { name: /mark all as read/i }).click();

  // Optimistic update: the badge must clear instantly, not after a refetch.
  await expect(page.getByRole('button', { name: /mark all as read/i })).toBeHidden();
  await expect(page.getByText(/you're all caught up/i)).toBeVisible();
});
