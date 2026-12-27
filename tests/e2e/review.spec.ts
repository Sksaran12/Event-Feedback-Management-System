import { expect, test } from '@playwright/test';
import {
  UTC_TIMESTAMP_PATTERN,
  errorEnvelope,
  horizontalOverflow,
  runToken,
  submitViaApi,
} from '../support/e2e-helpers';

const EMPTY_LIST_BODY = JSON.stringify({
  items: [],
  pagination: { limit: 10, offset: 0, total: 0, hasMore: false },
});

test.describe('review page', () => {
  test('lists saved feedback newest first with event title, rating, comment, and time', async ({
    page,
    request,
  }) => {
    const token = runToken();
    const older = await submitViaApi(request, {
      eventId: 'evt-seed-003',
      rating: 3,
      comment: `Review order A ${token}`,
    });
    const newer = await submitViaApi(request, {
      eventId: 'evt-seed-003',
      rating: 4,
      comment: `Review order B ${token}`,
    });

    await page.goto('/#/review');

    await expect(page.getByRole('heading', { level: 1, name: 'Review feedback' })).toBeVisible();
    await expect(page.locator('#review-count')).toHaveText(/Showing \d+ of \d+ responses\./);
    await expect(page.locator('#review-event')).toHaveValue('');
    await expect(page.locator('#review-event option')).toHaveCount(5);

    const cards = page.locator('.feedback-card');
    await expect(cards.first()).toContainText(`Review order B ${token}`);
    await expect(cards.nth(1)).toContainText(`Review order A ${token}`);

    const newestCard = cards.first();
    await expect(newestCard.getByRole('heading', { level: 2 })).toHaveText(
      'Open Source Contribution Day',
    );
    await expect(newestCard).toContainText(`Response #${newer.id}`);
    await expect(newestCard).toContainText('4 / 5');
    await expect(newestCard).toContainText('Very good');
    const newestTime = newestCard.locator('time');
    await expect(newestTime).toHaveAttribute('datetime', newer.createdAt);
    await expect(newestTime).toHaveAttribute('datetime', UTC_TIMESTAMP_PATTERN);
    await expect(newestTime).toContainText('UTC');

    const olderCard = cards.nth(1);
    await expect(olderCard).toContainText(`Response #${older.id}`);
    await expect(olderCard).toContainText('3 / 5');
    await expect(olderCard).toContainText('Good');
    await expect(olderCard.locator('time')).toHaveAttribute('datetime', older.createdAt);
    await expect(page.locator('#review-count')).toHaveText(/^Showing \d+ of \d+ responses\.$/);
  });

  test('filters feedback by event and can return to all events', async ({ page, request }) => {
    const token = runToken();
    await submitViaApi(request, {
      eventId: 'evt-seed-004',
      rating: 5,
      comment: `Filter check ${token}`,
    });

    await page.goto('/#/review?event=evt-seed-004');

    const filter = page.locator('#review-event');
    await expect(filter).toHaveValue('evt-seed-004');
    await expect(page.locator('#review-event option:checked')).toHaveText(
      'Design Systems Roundtable',
    );

    const cards = page.locator('.feedback-card');
    await expect(cards.first()).toContainText(`Filter check ${token}`);
    await expect(cards.first().getByRole('heading', { level: 2 })).toHaveText(
      'Design Systems Roundtable',
    );
    const filteredTitles = await cards.locator('h2').allTextContents();
    expect(filteredTitles.length).toBeGreaterThan(0);
    for (const title of filteredTitles) {
      expect(title).toBe('Design Systems Roundtable');
    }

    // Switching the filter requests the chosen event and replaces the list.
    await filter.selectOption('evt-seed-003');
    await expect(cards.first().getByRole('heading', { level: 2 })).toHaveText(
      'Open Source Contribution Day',
    );
    const switchedTitles = await cards.locator('h2').allTextContents();
    expect(switchedTitles.length).toBeGreaterThan(0);
    for (const title of switchedTitles) {
      expect(title).toBe('Open Source Contribution Day');
    }
    await expect(page.locator('#review-content')).not.toContainText(`Filter check ${token}`);

    // "All events" brings back the newest record across every event.
    await filter.selectOption('');
    await expect(filter).toHaveValue('');
    await expect(cards.first()).toContainText(`Filter check ${token}`);
    await expect(cards.first().getByRole('heading', { level: 2 })).toHaveText(
      'Design Systems Roundtable',
    );
  });

  test('paginates with Load more and recovers from a failed next page', async ({
    page,
    request,
  }) => {
    const token = runToken();
    for (let index = 1; index <= 12; index += 1) {
      await submitViaApi(request, {
        eventId: 'evt-seed-002',
        rating: (index % 5) + 1,
        comment: `Page item ${String(index).padStart(2, '0')} ${token}`,
      });
    }

    let failNextPageOnce = true;
    await page.route('**/api/feedback*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      const url = new URL(route.request().url());
      if (url.searchParams.get('offset') === '10' && failNextPageOnce) {
        failNextPageOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'More feedback could not be loaded.'),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/#/review?event=evt-seed-002');
    const cards = page.locator('.feedback-card');
    await expect(cards).toHaveCount(10);
    await expect(page.locator('#review-count')).toHaveText('Showing 10 of 12 responses.');
    await expect(cards.first()).toContainText(`Page item 12 ${token}`);
    await expect(cards.nth(9)).toContainText(`Page item 03 ${token}`);
    const loadMore = page.locator('#review-load-more');
    await expect(loadMore).toBeVisible();
    await expect(page.locator('#review-end')).toHaveCount(0);

    // First attempt fails: existing cards stay, an inline error is focused.
    await loadMore.click();
    const moreError = page.locator('#review-more-error');
    await expect(moreError).toBeVisible();
    await expect(moreError).toBeFocused();
    await expect(moreError).toHaveText('More feedback could not be loaded.');
    await expect(cards).toHaveCount(10);
    await expect(loadMore).toHaveText('Try loading more again');
    await expect(page.locator('#review-count')).toHaveText('Showing 10 of 12 responses.');

    // Retry appends the remaining items and announces the end of the list.
    await loadMore.click();
    await expect(cards).toHaveCount(12);
    await expect(page.locator('#review-count')).toHaveText('Showing 12 of 12 responses.');
    await expect(cards.nth(10)).toContainText(`Page item 02 ${token}`);
    await expect(cards.nth(11)).toContainText(`Page item 01 ${token}`);
    await expect(page.locator('#review-end')).toHaveText(
      'You have reached the end — showing all 12 responses.',
    );
    await expect(page.locator('#review-load-more')).toHaveCount(0);
    await expect(cards.nth(10).getByRole('heading', { level: 2 })).toBeFocused();
  });

  test('shows loading, an error with retry, and then the list', async ({ page }) => {
    let failNext = true;
    await page.route('**/api/feedback*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      // Keep the first request in flight long enough to assert the loading state reliably.
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (failNext) {
        failNext = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'The feedback list could not be loaded.'),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/#/review');

    const content = page.locator('#review-content');
    await expect(content.locator('.state-panel-loading')).toContainText('Loading feedback…');
    await expect(page.locator('#review-count')).toHaveText('Loading feedback…');

    const panel = content.locator('.state-panel-error');
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole('heading', { level: 2, name: 'Feedback could not be loaded' }),
    ).toBeFocused();
    await expect(panel).toContainText('The feedback list could not be loaded.');
    await expect(page.locator('#review-count')).toHaveText('Feedback unavailable.');
    await expect(content.locator('.state-panel-loading')).toHaveCount(0);

    await panel.getByRole('button', { name: 'Try again' }).click();
    await expect(content.locator('.state-panel-loading')).toBeVisible();
    await expect(content.locator('.state-panel-loading')).toHaveCount(0);
    await expect(content.locator('.state-panel-error')).toHaveCount(0);
    await expect(page.locator('#review-count')).toHaveText(
      /Showing \d+ of \d+ responses\.|No feedback yet\./,
    );
  });

  test('shows an empty state and an explanatory empty filtered state', async ({ page }) => {
    await page.route('**/api/feedback*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: EMPTY_LIST_BODY,
      });
    });

    await page.goto('/#/review');
    await expect(page.getByRole('heading', { level: 2, name: 'No feedback yet' })).toBeVisible();
    await expect(page.locator('#review-count')).toHaveText('No feedback yet.');
    await expect(page.locator('#review-content')).toContainText(
      'No responses have been saved yet.',
    );
    await expect(page.getByRole('link', { name: 'Share your feedback' })).toHaveAttribute(
      'href',
      '#/feedback',
    );
    await expect(page.locator('#review-load-more')).toHaveCount(0);
    await expect(page.locator('#feedback-list')).toHaveCount(0);

    await page.goto('/#/review?event=evt-seed-004');
    const filter = page.locator('#review-event');
    await expect(filter).toHaveValue('evt-seed-004');
    await expect(
      page.getByRole('heading', { level: 2, name: 'No feedback for this event yet' }),
    ).toBeVisible();
    await expect(page.locator('#review-count')).toHaveText('No feedback for this event yet.');
    await expect(page.getByRole('link', { name: 'Share your feedback' })).toHaveAttribute(
      'href',
      '#/feedback?event=evt-seed-004',
    );

    const clear = page.getByRole('button', { name: 'Show all feedback' });
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(filter).toHaveValue('');
    await expect(page.getByRole('heading', { level: 2, name: 'No feedback yet' })).toBeVisible();
    await expect(page.locator('#review-count')).toHaveText('No feedback yet.');
  });

  test('renders hostile HTML-like comments as inert text, never as markup', async ({
    page,
    request,
  }) => {
    const token = runToken();
    const hostile = `<img src=x onerror="window.__efmsXss=1"> <script>window.__efmsXss=2</script> ${token}`;
    await submitViaApi(request, {
      eventId: 'evt-seed-001',
      rating: 1,
      comment: hostile,
    });

    await page.goto('/#/review?event=evt-seed-001');
    const card = page.locator('.feedback-card').first();
    await expect(card).toContainText(token);
    await expect(card.locator('.feedback-comment')).toHaveText(hostile);
    await expect(card.locator('img, script')).toHaveCount(0);
    const executedFlag = await page.evaluate(
      () => (window as Window & { __efmsXss?: number }).__efmsXss ?? null,
    );
    expect(executedFlag).toBeNull();
  });

  test('review page fits without horizontal overflow at 320px with long comments', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await submitViaApi(request, {
      eventId: 'evt-seed-001',
      rating: 1,
      comment: `Long-unbroken-${'x'.repeat(160)}`,
    });

    await page.goto('/#/review');
    await expect(page.locator('.feedback-card').first()).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

    await page.locator('#review-event').selectOption('evt-seed-003');
    await expect(page.locator('#review-content .state-panel-loading')).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});
