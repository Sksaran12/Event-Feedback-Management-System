import { expect, test, type Page } from '@playwright/test';
import {
  UTC_TIMESTAMP_PATTERN,
  errorEnvelope,
  horizontalOverflow,
  runToken,
} from '../support/e2e-helpers';

const SEND_LABEL = 'Send feedback';
const PENDING_LABEL = 'Sending feedback…';

async function fillValidDraft(
  page: Page,
  values: { eventId?: string; rating?: number; comment: string },
): Promise<void> {
  await page.locator('#feedback-event').selectOption(values.eventId ?? 'evt-seed-001');
  await page.locator(`#feedback-rating-${values.rating ?? 4}`).check();
  await page.locator('#feedback-comment').fill(values.comment);
}

test.describe('feedback form', () => {
  test('empty submit shows a focused error summary and inline field errors', async ({ page }) => {
    const postRequests: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') {
        postRequests.push(request.url());
      }
    });

    await page.goto('/#/feedback');
    await page.getByRole('button', { name: SEND_LABEL }).click();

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
    await expect(page.locator('#feedback-event-error')).toBeVisible();
    await expect(page.locator('#feedback-rating-error')).toHaveText('Choose a rating from 1 to 5.');
    await expect(page.locator('#feedback-comment-error')).toHaveText('Enter a comment.');
    await expect(page.locator('#feedback-success')).toHaveCount(0);
    await expect(page.locator('#feedback-submit-error')).toHaveCount(0);
    expect(postRequests).toEqual([]);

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
    await page.getByRole('button', { name: SEND_LABEL }).click();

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
    await page.getByRole('button', { name: SEND_LABEL }).click();

    await expect(page.locator('#feedback-error-summary')).toBeFocused();
    await expect(page.locator('#feedback-error-summary').getByRole('listitem')).toHaveCount(1);
    await expect(page.locator('#feedback-error-summary')).toContainText(
      'Comment must be 1,000 characters or fewer (after trimming).',
    );
    await expect(page.locator('#feedback-comment')).toHaveValue(overlong);
    await expect(page.locator('#feedback-success')).toHaveCount(0);

    // Exactly 1,000 characters after trimming is accepted and saved trimmed.
    await page.locator('#feedback-comment').fill(`  ${'a'.repeat(1000)}  `);
    await expect(page.locator('#feedback-comment-count')).toHaveText('1,000 / 1,000 characters');
    await page.getByRole('button', { name: SEND_LABEL }).click();

    const success = page.locator('#feedback-success');
    await expect(success).toBeVisible();
    await expect(success).toBeFocused();
    await expect(success).toContainText('record #');
    const savedComment = await success.locator('.preview-row dd').nth(2).textContent();
    expect(savedComment).toBe('a'.repeat(1000));
  });

  test('submitting valid feedback saves one record and shows a receipt', async ({ page }) => {
    const postRequests: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/feedback') {
        postRequests.push(request.url());
      }
    });

    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Events' }).click();
    await page.getByRole('link', { name: 'Give feedback for Community Tech Meetup' }).click();
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');

    await page.locator('#feedback-rating-5').check();
    await page.locator('#feedback-comment').fill('  Clear talks and a welcoming crowd.  ');
    await page.getByRole('button', { name: SEND_LABEL }).click();

    const success = page.locator('#feedback-success');
    await expect(success).toBeVisible();
    await expect(success).toBeFocused();
    await expect(success.getByRole('heading', { level: 2 })).toHaveText(
      'Thank you — your feedback was saved',
    );
    await expect(success).toContainText('Community Tech Meetup');
    await expect(success).toContainText('5 out of 5 — Excellent');
    const savedComment = await success.locator('.preview-row dd').nth(2).textContent();
    expect(savedComment).toBe('Clear talks and a welcoming crowd.');
    const savedTime = success.locator('time');
    await expect(savedTime).toHaveAttribute('datetime', UTC_TIMESTAMP_PATTERN);
    await expect(savedTime).toContainText('UTC');
    await expect(page.locator('#feedback-error-summary')).toHaveCount(0);
    expect(postRequests).toHaveLength(1);

    // The form is cleared after a confirmed save.
    await expect(page.locator('#feedback-event')).toHaveValue('');
    await expect(page.locator('#feedback-rating-5')).not.toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue('');
    await expect(page.locator('#feedback-comment-count')).toHaveText('0 / 1,000 characters');
    await expect(page.getByRole('button', { name: SEND_LABEL })).toBeEnabled();

    // The receipt links straight to the persisted feedback in the review view.
    const reviewLink = success.getByRole('link', { name: 'Review feedback for this event' });
    await expect(reviewLink).toHaveAttribute('href', '#/review?event=evt-seed-001');
    await reviewLink.click();
    await expect(page).toHaveURL(/#\/review\?event=evt-seed-001$/);
    await expect(page.locator('#review-event')).toHaveValue('evt-seed-001');
    const firstCard = page.locator('.feedback-card').first();
    await expect(firstCard.getByRole('heading', { level: 2 })).toHaveText('Community Tech Meetup');
    await expect(firstCard).toContainText('Clear talks and a welcoming crowd.');
    await expect(firstCard).toContainText('5 / 5');
    await expect(firstCard).toContainText('Excellent');
  });

  test('successful submit shows a dismissible popup message', async ({ page }) => {
    await page.goto('/#/feedback');
    await page.locator('#feedback-event').selectOption('evt-seed-001');
    await page.locator('#feedback-rating-4').check();
    await page.locator('#feedback-comment').fill('Popup confirmation check.');
    await page.getByRole('button', { name: SEND_LABEL }).click();

    const toast = page.locator('#feedback-success-toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('Feedback saved');
    await expect(toast).toContainText('record #');
    await expect(page.locator('#feedback-success')).toBeFocused();

    await toast.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(toast).toHaveCount(0);
    await expect(page.locator('#feedback-success')).toBeFocused();
  });

  test('editing clears the success receipt and Clear form resets the form', async ({ page }) => {
    await page.goto('/#/feedback');
    await page.locator('#feedback-event').selectOption('evt-seed-003');
    await page.locator('#feedback-rating-3').check();
    await page.locator('#feedback-comment').fill('Useful contribution day.');
    await page.getByRole('button', { name: SEND_LABEL }).click();
    await expect(page.locator('#feedback-success')).toBeVisible();

    await page.locator('#feedback-comment').fill('Useful contribution day, updated.');
    await expect(page.locator('#feedback-success')).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear form' }).click();
    await expect(page.locator('#feedback-event')).toHaveValue('');
    await expect(page.locator('#feedback-rating-3')).not.toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue('');
    await expect(page.locator('#feedback-comment-count')).toHaveText('0 / 1,000 characters');
    await expect(page.locator('#feedback-event')).toBeFocused();
    await expect(page.locator('#feedback-error-summary')).toHaveCount(0);
    await expect(page.locator('#feedback-event-error')).toBeHidden();
    await expect(page.locator('#feedback-rating-error')).toBeHidden();
    await expect(page.locator('#feedback-comment-error')).toBeHidden();
  });

  test('maps server validation, unknown-event, and success responses in order', async ({
    page,
  }) => {
    let attempts = 0;
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: errorEnvelope('UNKNOWN_EVENT', 'The selected event does not exist.'),
        });
      } else if (attempts === 2) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: errorEnvelope('VALIDATION_ERROR', 'The request contains invalid feedback fields.', {
            comment: 'Enter a comment.',
          }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto('/#/feedback');
    await fillValidDraft(page, { comment: 'Server error mapping check.' });
    await page.getByRole('button', { name: SEND_LABEL }).click();

    // 404 UNKNOWN_EVENT is mapped onto the event field; entries are kept.
    let summary = page.locator('#feedback-error-summary');
    await expect(summary).toBeFocused();
    await expect(summary.getByRole('listitem')).toHaveCount(1);
    await expect(summary.getByRole('link', { name: 'Select a valid event.' })).toBeVisible();
    await expect(page.locator('#feedback-event')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');
    await expect(page.locator('#feedback-rating-4')).toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue('Server error mapping check.');

    // 400 VALIDATION_ERROR paints the server's field message; entries are kept.
    await page.getByRole('button', { name: SEND_LABEL }).click();
    summary = page.locator('#feedback-error-summary');
    await expect(summary).toBeFocused();
    await expect(summary.getByRole('listitem')).toHaveCount(1);
    await expect(summary.getByRole('link', { name: 'Enter a comment.' })).toBeVisible();
    await expect(page.locator('#feedback-comment')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-event')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#feedback-comment')).toHaveValue('Server error mapping check.');
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');

    // A real retry reaches the API and succeeds.
    await page.getByRole('button', { name: SEND_LABEL }).click();
    await expect(page.locator('#feedback-success')).toBeVisible();
    await expect(page.locator('#feedback-success')).toBeFocused();
    expect(attempts).toBe(3);
  });

  test('explains a rate-limit response and lets the user retry', async ({ page }) => {
    let attempts = 0;
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          headers: { 'Retry-After': '30' },
          body: errorEnvelope(
            'RATE_LIMITED',
            'Too many feedback submissions. Please wait a moment and try again.',
          ),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/#/feedback');
    await fillValidDraft(page, { rating: 2, comment: 'Rate limit retry check.' });
    await page.getByRole('button', { name: SEND_LABEL }).click();

    const panel = page.locator('#feedback-submit-error');
    await expect(panel).toBeVisible();
    await expect(panel).toBeFocused();
    await expect(panel).toContainText('We could not save your feedback');
    await expect(panel).toContainText('Too many submissions were sent in a short time.');
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');
    await expect(page.locator('#feedback-rating-2')).toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue('Rate limit retry check.');
    await expect(page.getByRole('button', { name: SEND_LABEL })).toBeEnabled();

    await panel.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('#feedback-success')).toBeVisible();
    expect(attempts).toBe(2);
  });

  test('network failure keeps the form entries and retry saves the feedback', async ({ page }) => {
    let attempts = 0;
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      attempts += 1;
      if (attempts === 1) {
        await route.abort('failed');
        return;
      }
      await route.continue();
    });

    await page.goto('/#/feedback');
    await fillValidDraft(page, { rating: 3, comment: 'Network retry check should persist.' });
    await page.getByRole('button', { name: SEND_LABEL }).click();

    const panel = page.locator('#feedback-submit-error');
    await expect(panel).toBeVisible();
    await expect(panel).toBeFocused();
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText(
      'We could not save your feedback',
    );
    await expect(panel).toContainText(
      'We could not reach the server, so your feedback was not saved.',
    );
    await expect(page.locator('#feedback-pending')).toHaveCount(0);
    await expect(page.locator('#feedback-success')).toHaveCount(0);
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-001');
    await expect(page.locator('#feedback-rating-3')).toBeChecked();
    await expect(page.locator('#feedback-comment')).toHaveValue(
      'Network retry check should persist.',
    );
    await expect(page.locator('#feedback-event')).toBeEnabled();
    await expect(page.locator('#feedback-comment')).toBeEnabled();
    await expect(page.getByRole('button', { name: SEND_LABEL })).toBeEnabled();
    await expect(page.locator('#feedback-form')).toHaveAttribute('aria-busy', 'false');

    await panel.getByRole('button', { name: 'Try again' }).click();
    const success = page.locator('#feedback-success');
    await expect(success).toBeVisible();
    await expect(success).toContainText('Network retry check should persist.');
    expect(attempts).toBe(2);
  });

  test('disables the form while pending and never double-submits', async ({ page }) => {
    let postCount = 0;
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      postCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.continue();
    });

    await page.goto('/#/feedback');
    await fillValidDraft(page, { comment: 'Pending duplicate protection check.' });
    const submit = page.getByRole('button', { name: SEND_LABEL });
    await submit.click();

    await expect(page.locator('#feedback-submit')).toBeDisabled();
    await expect(page.locator('#feedback-submit')).toHaveText(PENDING_LABEL);
    await expect(page.locator('#feedback-reset')).toBeDisabled();
    await expect(page.locator('#feedback-event')).toBeDisabled();
    await expect(page.locator('#feedback-comment')).toBeDisabled();
    await expect(page.locator('#feedback-rating-4')).toBeDisabled();
    await expect(page.locator('#feedback-pending')).toBeVisible();
    await expect(page.locator('#feedback-pending')).toBeFocused();
    await expect(page.locator('#feedback-form')).toHaveAttribute('aria-busy', 'true');

    // Even a programmatic second submit while pending must be ignored.
    await page
      .locator('#feedback-form')
      .evaluate((form) => (form as HTMLFormElement).requestSubmit());
    await page.locator('#feedback-form').dispatchEvent('submit');

    const success = page.locator('#feedback-success');
    await expect(success).toBeVisible();
    await expect(success).toContainText('Pending duplicate protection check.');
    expect(postCount).toBe(1);
    await expect(page.locator('#feedback-submit')).toBeEnabled();
    await expect(page.locator('#feedback-submit')).toHaveText(SEND_LABEL);
    await expect(page.locator('#feedback-form')).toHaveAttribute('aria-busy', 'false');
  });

  test('feedback page shows loading, an error with retry, and then the form', async ({ page }) => {
    let requests = 0;
    let failNext = true;
    await page.route('**/api/events', async (route) => {
      requests += 1;
      if (failNext) {
        failNext = false;
        await new Promise((resolve) => setTimeout(resolve, 150));
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'The events list could not be loaded.'),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/#/feedback');
    await expect(page.locator('#feedback-form-container .state-panel-loading')).toContainText(
      'Loading events…',
    );

    const panel = page.locator('#feedback-form-container .state-panel-error');
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole('heading', { level: 2, name: 'The feedback form could not be loaded' }),
    ).toBeFocused();
    await expect(panel).toContainText('The events list could not be loaded.');
    await expect(page.locator('#feedback-form')).toHaveCount(0);

    await panel.getByRole('button', { name: 'Try again' }).click();
    const form = page.locator('#feedback-form');
    await expect(form).toBeVisible();
    await expect(form).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('#feedback-event')).toBeFocused();
    await expect(page.locator('#feedback-event option')).toHaveCount(5);
    expect(requests).toBe(2);
  });
});

test.describe('feedback form responsive layout', () => {
  const viewports = [
    { label: '320px', width: 320, height: 640 },
    { label: '768px', width: 768, height: 1024 },
    { label: '1280px', width: 1280, height: 800 },
  ];

  for (const viewport of viewports) {
    test(`core pages fit without horizontal overflow at ${viewport.label}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const nav = page.getByRole('navigation', { name: 'Primary' });

      await page.goto('/#/home');
      await expect(page.locator('#api-status')).toContainText('API connected');
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      if (viewport.label === '320px') {
        const toggle = page.locator('#nav-toggle');
        await expect(toggle).toBeVisible();
        await toggle.click();
        await expect(nav.getByRole('link', { name: 'Review' })).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        await page.keyboard.press('Escape');
      } else {
        await expect(nav.getByRole('link', { name: 'Review' })).toBeVisible();
      }

      await page.goto('/#/events');
      await expect(page.locator('article.event-row')).toHaveCount(4);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await page.goto('/#/feedback');
      await expect(page.locator('#feedback-form')).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await page.goto('/#/review');
      await expect(page.locator('#review-count')).toHaveText(
        /Showing \d+ of \d+ responses\.|No feedback yet\./,
      );
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await page.goto('/#/not-found');
      await expect(
        page.getByRole('heading', { level: 1, name: 'We could not find that page' }),
      ).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test('feedback error and success states fit at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/#/feedback');

    await page.getByRole('button', { name: SEND_LABEL }).click();
    await expect(page.locator('#feedback-error-summary')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

    await page.locator('#feedback-event').selectOption('evt-seed-004');
    await page.locator('#feedback-rating-2').check();
    await page.locator('#feedback-comment').fill('A'.repeat(200));
    await page.getByRole('button', { name: SEND_LABEL }).click();
    await expect(page.locator('#feedback-success')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('a server error panel fits at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      await route.abort('failed');
    });
    await page.goto('/#/feedback');
    await fillValidDraft(page, { comment: `Overflow check ${runToken()}`.repeat(4) });
    await page.getByRole('button', { name: SEND_LABEL }).click();
    await expect(page.locator('#feedback-submit-error')).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});
