import { expect, test } from '@playwright/test';

test.describe('Fortora Avex Trade End-to-End Flows', () => {
  test('redirects unauthenticated users from protected routes to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin/overview');
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('renders public registration form and validates password match', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Create Your Fortora Account/i })).toBeVisible();

    await page.getByLabel('First Name').fill('Aria');
    await page.getByLabel('Last Name').fill('Chen');
    await page.getByLabel('Username').fill('aria_chen');
    await page.getByLabel('Email Address').fill('aria.chen@example.com');
    await page.getByLabel('Password', { exact: true }).fill('StrongPass123');
    await page.getByLabel('Confirm Password').fill('Mismatch123');
    await page.getByRole('button', { name: /Submit Registration/i }).click();

    await expect(page.getByRole('alert')).toContainText('Passwords do not match');
  });
});
