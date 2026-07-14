import { expect, test } from '@playwright/test';
import { CUSTOMER, loginAs, mockApi } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await loginAs(page, CUSTOMER);
  await mockApi(page);
});

test('the wallet page requests wallet-scoped transactions only', async ({ page }) => {
  const request = page.waitForRequest(
    (r) => r.url().includes('/wallet/transactions') && r.url().includes('scope=wallet'),
  );

  await page.goto('/wallet');
  await request; // resolves only if the client asked for scope=wallet
});

test('the wallet page hides BNPL purchases and installment repayments', async ({ page }) => {
  await page.goto('/wallet');

  // Top-up and withdrawal belong here...
  await expect(page.getByText(/esewa/i).first()).toBeVisible();

  // ...but BNPL activity does not. Root cause: the endpoint returned every
  // transaction regardless of whether it touched the wallet balance.
  await expect(page.getByText(/installment/i)).toHaveCount(0);
  await expect(page.getByText(/purchase/i)).toHaveCount(0);
});

test('the transaction history page still requests everything', async ({ page }) => {
  const request = page.waitForRequest((r) => r.url().includes('/wallet/transactions'));

  await page.goto('/transactions');

  // Must NOT be narrowed to the wallet scope — this page shows all activity.
  expect((await request).url()).not.toContain('scope=wallet');
});

test('the header shows the real wallet balance immediately after login', async ({ page }) => {
  // Regression: the header rendered 0 until the user visited the Wallet page,
  // because nothing fetched the balance on load.
  await page.goto('/dashboard');

  await expect(page.getByText(/Rs\.\s*1,670\.5/).first()).toBeVisible();
});

test('the header balance survives a page refresh', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByText(/Rs\.\s*1,670\.5/).first()).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Rs\.\s*1,670\.5/).first()).toBeVisible();
});
