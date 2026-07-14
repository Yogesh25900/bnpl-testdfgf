import { expect, test } from '@playwright/test';
import { ADMIN, CUSTOMER, loginAs, mockApi } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await loginAs(page, ADMIN);
  await mockApi(page, { __user: ADMIN });
});

test('admin dashboard renders for an admin user', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByText(/dashboard/i).first()).toBeVisible();
});

test('a customer cannot reach the admin area', async ({ page }) => {
  // Re-seed as a customer AND re-mock /users/me, or the app would refetch the
  // admin profile and hand the role straight back.
  await loginAs(page, CUSTOMER);
  await mockApi(page, { __user: CUSTOMER });

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('user management lists users from the API', async ({ page }) => {
  await page.goto('/admin/users');

  await expect(page.getByText('Nikita Thapa').first()).toBeVisible();
  await expect(page.getByText('Ram Bahadur')).toBeVisible();
});

test('"Add New User" opens a real creation form', async ({ page }) => {
  await page.goto('/admin/users');

  // Regression: this button used to only fire a toast saying users self-register.
  await page.getByRole('button', { name: /add new user/i }).click();
  await expect(page.getByRole('heading', { name: /add new user/i })).toBeVisible();
});

test('creating a user posts phone, name and the OTP flag', async ({ page }) => {
  await page.goto('/admin/users');
  await page.getByRole('button', { name: /add new user/i }).click();

  await page.getByPlaceholder('98XXXXXXXX').fill('9812345678');
  await page.getByPlaceholder('Nikita Thapa').fill('New Person');

  const request = page.waitForRequest(
    (r) => r.url().endsWith('/admin/users') && r.method() === 'POST',
  );
  await page.getByRole('button', { name: /create user/i }).click();

  const body = (await request).postDataJSON();
  expect(body).toMatchObject({
    phone: '9812345678',
    full_name: 'New Person',
    send_otp: true,
  });
});

test('creating a user requires a phone and a name', async ({ page }) => {
  await page.goto('/admin/users');
  await page.getByRole('button', { name: /add new user/i }).click();

  let posted = false;
  page.on('request', (r) => {
    if (r.url().endsWith('/admin/users') && r.method() === 'POST') posted = true;
  });

  await page.getByRole('button', { name: /create user/i }).click();
  await page.waitForTimeout(300);

  expect(posted).toBe(false);
});

test('order management shows a real product image, not an initials tile', async ({ page }) => {
  await page.goto('/admin/orders');

  await expect(page.getByText('iPhone 15 Pro')).toBeVisible();
  // The row must render an <img>; it previously drew a letter tile from the name.
  await expect(page.locator('table img').first()).toBeVisible();
});

test('admin KYC review lists submitted applications', async ({ page }) => {
  await page.goto('/admin/kyc');

  // Regression: the API helper unwrapped the paginated envelope down to a bare
  // array, so the page read `.data` off an array and always rendered empty.
  await expect(page.getByText('Nikita Thapa').first()).toBeVisible();
});
