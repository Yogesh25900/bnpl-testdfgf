import { expect, test } from '@playwright/test';
import { mockApi } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('landing page renders the Sajilo Kishta hero', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Sajilo Kishta|Vite|BNPL/i);
  await expect(page.getByText(/Sajilo Kishta/i).first()).toBeVisible();
});

test('landing page header navigates to the login screen', async ({ page }) => {
  await page.goto('/');
  // The header uses a button + navigate(), not an anchor.
  await page.getByRole('button', { name: /^login$/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
});

test('login page asks for a phone number', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('input').first()).toBeVisible();
  await expect(page.getByRole('button').first()).toBeVisible();
});

test('register page shows the phone step of the stepper', async ({ page }) => {
  await page.goto('/register');
  await expect(page.getByText(/get started|phone/i).first()).toBeVisible();
});

test('an unauthenticated visitor cannot reach the dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  // ProtectedRoute must bounce them to the login screen.
  await expect(page).toHaveURL(/\/login/);
});
