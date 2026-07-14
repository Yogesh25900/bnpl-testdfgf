import { expect, test } from '@playwright/test';
import { CUSTOMER, loginAs, mockApi } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await loginAs(page, CUSTOMER);
  await mockApi(page);
});

test('profile page renders the Account Settings hero', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: /account settings/i })).toBeVisible();
});

test('profile fields are pre-filled from the API', async ({ page }) => {
  await page.goto('/profile');

  await expect(page.locator('input[value="Nikita Thapa"]')).toBeVisible();
  await expect(page.locator('input[value="nikita@gmail.com"]')).toBeVisible();
  // Phone is the login identifier and must not be editable here.
  await expect(page.locator('input[readonly]')).toHaveValue('+9779827712299');
});

test('the change-photo control is present and wired to a file input', async ({ page }) => {
  await page.goto('/profile');

  // Regression: this used to be a dead button with no handler at all.
  await expect(page.getByRole('button', { name: /change photo/i })).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(1);
});

test('saving the profile PUTs to /users/me', async ({ page }) => {
  await page.goto('/profile');

  await page.locator('input[value="Nikita Thapa"]').fill('Nikita T.');

  const request = page.waitForRequest(
    (r) => r.url().includes('/users/me') && r.method() === 'PUT',
  );
  await page.getByRole('button', { name: /save changes/i }).click();

  const body = (await request).postDataJSON();
  expect(body.full_name).toBe('Nikita T.');
});

test('blank optional fields are omitted rather than sent as empty strings', async ({ page }) => {
  await page.goto('/profile');

  await page.locator('input[value="nikita@gmail.com"]').fill('');

  const request = page.waitForRequest(
    (r) => r.url().includes('/users/me') && r.method() === 'PUT',
  );
  await page.getByRole('button', { name: /save changes/i }).click();

  // Regression: sending email:'' failed @IsEmail server-side and 400'd the
  // whole update, so the profile silently never saved.
  const body = (await request).postDataJSON();
  expect(body.email).toBeUndefined();
});
