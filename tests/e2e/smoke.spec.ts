import { expect, test } from '@playwright/test';

test.describe('G0 scaffold smoke', () => {
  test('home shell loads and reports a healthy API', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Event Feedback Management System');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Event Feedback Management System' }),
    ).toBeVisible();

    await expect(page.locator('#api-status')).toContainText('API connected');
    await expect(page.locator('#health-status')).toContainText('API health: ready.');
  });

  test('skip link moves focus to main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});
