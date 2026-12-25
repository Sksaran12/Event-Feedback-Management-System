import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test.describe('Level 1 accessibility scans', () => {
  test('home page has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/#/home');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#api-status')).toContainText('API connected');
    await expectNoAxeViolations(page);
  });

  test('events page has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/#/events');
    await expect(page.locator('article.event-card')).toHaveCount(4);
    await expectNoAxeViolations(page);
  });

  test('feedback page initial, error, and preview states have no axe violations', async ({
    page,
  }) => {
    await page.goto('/#/feedback');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Share your feedback' }),
    ).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-error-summary')).toBeVisible();
    await expectNoAxeViolations(page);

    await page.locator('#feedback-event').selectOption('evt-seed-002');
    await page.locator('#feedback-rating-4').check();
    await page.locator('#feedback-comment').fill('Helpful workshop with clear examples.');
    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-preview')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('not-found page has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/#/missing-page');
    await expect(
      page.getByRole('heading', { level: 1, name: 'We could not find that page' }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
