import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('G0 scaffold accessibility smoke', () => {
  test('home shell has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#api-status')).toContainText('API connected');

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
