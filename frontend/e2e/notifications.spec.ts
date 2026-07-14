import { expect, test } from '@playwright/test';
import { CUSTOMER, loginAs, mockApi } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await loginAs(page, CUSTOMER);
});

test('notifications page lists notifications from the API', async ({ page }) => {
  await mockApi(page);
  await page.goto('/notifications');

  // Regression: this page used to render eight hardcoded 2024 fixtures and
  // never call the API at all.
  await expect(page.getByText('Order Delivered')).toBeVisible();
  await expect(page.getByText('KYC Verified')).toBeVisible();
});

test('the unread filter hides notifications that are already read', async ({ page }) => {
  await mockApi(page);
  await page.goto('/notifications');

  await page.getByRole('button', { name: /^unread/i }).click();

  await expect(page.getByText('Order Delivered')).toBeVisible();
  await expect(page.getByText('KYC Verified')).toBeHidden();
});

test('"mark all as read" calls the API', async ({ page }) => {
  await mockApi(page);
  await page.goto('/notifications');

  const request = page.waitForRequest(
    (r) => r.url().includes('/notifications/read-all') && r.method() === 'PATCH',
  );
  await page.getByRole('button', { name: /mark all as read/i }).click();
  await request;
});

test('the empty state appears when there are no notifications', async ({ page }) => {
  await mockApi(page, { __notifications: [] });
  await page.goto('/notifications');

  await expect(page.getByText(/no notifications/i).first()).toBeVisible();
});
