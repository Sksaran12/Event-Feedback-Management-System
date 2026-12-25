import { expect, test, type Page } from '@playwright/test';

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe('Level 1 feedback form', () => {
  test('empty submit shows a focused error summary and inline field errors', async ({ page }) => {
    await page.goto('/#/feedback');
    await page.getByRole('button', { name: 'Check my feedback' }).click();

    const summary = page.locator('#feedback-error-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary.getByRole('heading', { level: 2 })).toHaveText(
      'There is a problem with your feedback',
    );
    await expect(summary.getByRole('listitem')).toHaveCount(3);
    await expect(summary.getByRole('link', { name: 'Select an event.' })).toBeVisible();
    await expect(summary.getByRole('link', { name: 'Choose a rating from 1 to 5.' })).toBeVisible();
    await expect(summary.getByRole('link', { name: 'Enter a comment.' })).toBeVisible();

    await expect(page.locator('#feedback-event')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-rating')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-comment')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-event-error')).toHaveText('Select an event.');
    await expect(page.locator('#feedback-rating-error')).toHaveText('Choose a rating from 1 to 5.');
    await expect(page.locator('#feedback-comment-error')).toHaveText('Enter a comment.');
    await expect(page.locator('#feedback-preview')).toHaveCount(0);

    await summary.getByRole('link', { name: 'Select an event.' }).click();
    await expect(page.locator('#feedback-event')).toBeFocused();
    await expect(page).toHaveURL(/#\/feedback$/);

    await summary.getByRole('link', { name: 'Choose a rating from 1 to 5.' }).click();
    await expect(page.locator('#feedback-rating-1')).toBeFocused();
    await expect(page).toHaveURL(/#\/feedback$/);

    await summary.getByRole('link', { name: 'Enter a comment.' }).click();
    await expect(page.locator('#feedback-comment')).toBeFocused();
    await expect(page).toHaveURL(/#\/feedback$/);
  });

  test('rejects whitespace-only and overlong comments while keeping entries', async ({ page }) => {
    await page.goto('/#/feedback');
    await page.locator('#feedback-event').selectOption('evt-seed-001');
    await page.locator('#feedback-rating-4').check();
    await page.locator('#feedback-comment').fill('   \n  ');
    await page.getByRole('button', { name: 'Check my feedback' }).click();

    const summary = page.locator('#feedback-error-summary');
    await expect(summary).toBeFocused();
    await expect(summary.getByRole('listitem')).toHaveCount(1);
    await expect(summary).toContainText('Enter a comment.');
    await expect(page.locator('#feedback-comment')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-event')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');
    await expect(page.locator('#feedback-rating-4')).toBeChecked();

    const overlong = 'a'.repeat(1001);
    await page.locator('#feedback-comment').fill(overlong);
    await expect(page.locator('#feedback-comment-count')).toHaveText('1,001 / 1,000 characters');
    await page.getByRole('button', { name: 'Check my feedback' }).click();

    await expect(page.locator('#feedback-error-summary')).toBeFocused();
    await expect(page.locator('#feedback-error-summary').getByRole('listitem')).toHaveCount(1);
    await expect(page.locator('#feedback-error-summary')).toContainText(
      'Comment must be 1,000 characters or fewer (after trimming).',
    );
    await expect(page.locator('#feedback-comment')).toHaveValue(overlong);
    await expect(page.locator('#feedback-preview')).toHaveCount(0);

    // Exactly 1,000 characters after trimming is accepted.
    await page.locator('#feedback-comment').fill(`  ${'a'.repeat(1000)}  `);
    await expect(page.locator('#feedback-comment-count')).toHaveText('1,000 / 1,000 characters');
    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-preview')).toBeVisible();
    const previewedComment = await page
      .locator('#feedback-preview .preview-row dd')
      .nth(2)
      .textContent();
    expect(previewedComment).toBe('a'.repeat(1000));
  });

  test('valid input shows an honest local preview without sending a request', async ({ page }) => {
    const nonGetRequests: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') {
        nonGetRequests.push(`${request.method()} ${request.url()}`);
      }
    });

    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Events' }).click();
    await page.getByRole('link', { name: 'Give feedback for Community Tech Meetup' }).click();
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');

    await page.locator('#feedback-rating-5').check();
    await page.locator('#feedback-comment').fill('  Clear talks and a welcoming crowd.  ');
    await page.getByRole('button', { name: 'Check my feedback' }).click();

    const preview = page.locator('#feedback-preview');
    await expect(preview).toBeVisible();
    await expect(preview).toBeFocused();
    await expect(preview.getByRole('heading', { level: 2 })).toHaveText(
      'Preview only — your feedback was not sent or saved',
    );
    await expect(preview).toContainText('Community Tech Meetup');
    await expect(preview).toContainText('5 out of 5 — Excellent');
    const previewedComment = await preview.locator('.preview-row dd').nth(2).textContent();
    expect(previewedComment).toBe('Clear talks and a welcoming crowd.');
    await expect(page.locator('#feedback-error-summary')).toHaveCount(0);
    expect(nonGetRequests).toEqual([]);
  });

  test('editing hides a stale preview and Clear form resets the form', async ({ page }) => {
    await page.goto('/#/feedback');
    await page.locator('#feedback-event').selectOption('evt-seed-003');
    await page.locator('#feedback-rating-3').check();
    await page.locator('#feedback-comment').fill('Useful contribution day.');
    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-preview')).toBeVisible();

    await page.locator('#feedback-comment').fill('Useful contribution day, updated.');
    await expect(page.locator('#feedback-preview')).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear form' }).click();
    await expect(page.locator('#feedback-event')).toHaveValue('');
    await expect(page.locator('#feedback-rating-3')).not.toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue('');
    await expect(page.locator('#feedback-comment-count')).toHaveText('0 / 1,000 characters');
    await expect(page.locator('#feedback-event')).toBeFocused();
    await expect(page.locator('#feedback-error-summary')).toHaveCount(0);
  });
});

test.describe('Level 1 responsive layout', () => {
  const viewports = [
    { label: '320px', width: 320, height: 640 },
    { label: '768px', width: 768, height: 1024 },
    { label: '1280px', width: 1280, height: 800 },
  ];

  for (const viewport of viewports) {
    test(`core pages fit without horizontal overflow at ${viewport.label}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      for (const route of ['/#/home', '/#/events', '/#/feedback']) {
        await page.goto(route);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(
          await horizontalOverflow(page),
          `horizontal overflow on ${route} at ${viewport.label}`,
        ).toBeLessThanOrEqual(0);
      }
    });
  }

  test('feedback error and preview states fit at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/#/feedback');

    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-error-summary')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

    await page.locator('#feedback-event').selectOption('evt-seed-004');
    await page.locator('#feedback-rating-2').check();
    await page.locator('#feedback-comment').fill('A'.repeat(200));
    await page.getByRole('button', { name: 'Check my feedback' }).click();
    await expect(page.locator('#feedback-preview')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});
