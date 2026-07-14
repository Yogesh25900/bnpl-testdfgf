import { expect, test } from '@playwright/test';
import { CUSTOMER, loginAs, mockApi } from './support/mock-api';

/**
 * A user who has not submitted KYC yet, so the upload slots are enabled.
 * 'pending' is the real KycStatus enum value — not an invented one.
 */
const UNVERIFIED = { ...CUSTOMER, kyc_status: 'pending' };

test.beforeEach(async ({ page }) => {
  await loginAs(page, UNVERIFIED);
  await mockApi(page, {
    __user: UNVERIFIED,
    'GET /users/me/kyc': { data: { user: UNVERIFIED, current_application: null } },
  });
});

test('KYC page offers an upload slot for each document', async ({ page }) => {
  await page.goto('/kyc');

  // Each label also appears in the sidebar's "Selected files" summary, so scope
  // the assertion to the submission form.
  const form = page.locator('form');
  await expect(form.getByText('ID front')).toBeVisible();
  await expect(form.getByText('ID back')).toBeVisible();
  await expect(form.getByText('Selfie')).toBeVisible();

  // One real file input per document.
  await expect(page.locator('input[type="file"]')).toHaveCount(3);
});

test('choosing a document shows an image preview', async ({ page }) => {
  await page.goto('/kyc');

  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'id-front.png',
    mimeType: 'image/png',
    // 1x1 transparent PNG.
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    ),
  });

  await expect(page.getByAltText('ID front preview')).toBeVisible();
  await expect(page.getByText('id-front.png')).toBeVisible();
});

test('submitting without documents is blocked', async ({ page }) => {
  await page.goto('/kyc');

  let posted = false;
  page.on('request', (r) => {
    if (r.url().includes('/users/me/kyc') && r.method() === 'POST') posted = true;
  });

  await page.getByRole('button', { name: /submit kyc/i }).click();
  await page.waitForTimeout(300);

  expect(posted).toBe(false);
});
