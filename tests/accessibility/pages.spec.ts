import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { errorEnvelope, runToken, submitViaApi } from '../support/e2e-helpers';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

const EMPTY_LIST_BODY = JSON.stringify({
  items: [],
  pagination: { limit: 10, offset: 0, total: 0, hasMore: false },
});

test.describe('Level 4 accessibility scans', () => {
  test('home page has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/#/home');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#api-status')).toContainText('API connected');
    await expect(page.locator('#health-status')).toContainText('API health: ready.');
    await expectNoAxeViolations(page);
  });

  test('events page list has no automatically detectable axe violations', async ({ page }) => {
    await page.goto('/#/events');
    await expect(page.locator('article.event-row')).toHaveCount(4);
    await expect(page.locator('#events-content')).toHaveAttribute('aria-busy', 'false');
    await expectNoAxeViolations(page);
  });

  test('events page error and empty states have no axe violations', async ({ page }) => {
    let failNext = true;
    await page.route('**/api/events', async (route) => {
      if (failNext) {
        failNext = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'The events list could not be loaded.'),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ events: [] }),
      });
    });

    await page.goto('/#/events');
    const panel = page.locator('#events-content .state-panel-error');
    await expect(panel).toBeVisible();
    await expectNoAxeViolations(page);

    await panel.getByRole('button', { name: 'Try again' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'No events available yet' }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('feedback page initial and validation error states have no axe violations', async ({
    page,
  }) => {
    await page.goto('/#/feedback');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Share your feedback' }),
    ).toBeVisible();
    await expect(page.locator('#feedback-form')).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Send feedback' }).click();
    await expect(page.locator('#feedback-error-summary')).toBeVisible();
    await expect(page.locator('#feedback-error-summary')).toBeFocused();
    await expectNoAxeViolations(page);
  });

  test('feedback pending and saved receipt states have no axe violations', async ({ page }) => {
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });

    await page.goto('/#/feedback');
    await page.locator('#feedback-event').selectOption('evt-seed-001');
    await page.locator('#feedback-rating-4').check();
    await page
      .locator('#feedback-comment')
      .fill(`Accessible saved response ${runToken()} with clear talks.`);
    await page.getByRole('button', { name: 'Send feedback' }).click();

    await expect(page.locator('#feedback-pending')).toBeVisible();
    await expect(page.locator('#feedback-submit')).toBeDisabled();
    await expectNoAxeViolations(page);

    await expect(page.locator('#feedback-success')).toBeVisible();
    await expect(page.locator('#feedback-success')).toBeFocused();
    await expect(page.locator('#feedback-success-toast')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('feedback failure and events-load failure states have no axe violations', async ({
    page,
  }) => {
    let failEventsOnce = true;
    let failSubmitOnce = true;
    await page.route('**/api/events', async (route) => {
      if (failEventsOnce) {
        failEventsOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'The events list could not be loaded.'),
        });
        return;
      }
      await route.continue();
    });
    await page.route('**/api/feedback', async (route) => {
      if (route.request().method() === 'POST' && failSubmitOnce) {
        failSubmitOnce = false;
        await route.abort('failed');
        return;
      }
      await route.continue();
    });

    await page.goto('/#/feedback');
    const loadPanel = page.locator('#feedback-form-container .state-panel-error');
    await expect(loadPanel).toBeVisible();
    await expect(
      loadPanel.getByRole('heading', { level: 2, name: 'The feedback form could not be loaded' }),
    ).toBeFocused();
    await expectNoAxeViolations(page);

    await loadPanel.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('#feedback-form')).toBeVisible();
    await page.locator('#feedback-event').selectOption('evt-seed-003');
    await page.locator('#feedback-rating-2').check();
    await page.locator('#feedback-comment').fill('A comment kept after a network failure.');
    await page.getByRole('button', { name: 'Send feedback' }).click();

    const submitPanel = page.locator('#feedback-submit-error');
    await expect(submitPanel).toBeVisible();
    await expect(submitPanel).toBeFocused();
    await expectNoAxeViolations(page);
  });

  test('review page with saved feedback has no automatically detectable axe violations', async ({
    page,
    request,
  }) => {
    await submitViaApi(request, {
      eventId: 'evt-seed-004',
      rating: 5,
      comment: `Accessible review entry ${runToken()} with design system notes.`,
    });

    await page.goto('/#/review');
    await expect(page.locator('.feedback-card').first()).toBeVisible();
    await expect(
      page.locator('.feedback-card').first().getByRole('heading', { level: 2 }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('review page empty and error states have no axe violations', async ({ page }) => {
    let failNext = true;
    await page.route('**/api/feedback*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      if (failNext) {
        failNext = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: errorEnvelope('INTERNAL_ERROR', 'The feedback list could not be loaded.'),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: EMPTY_LIST_BODY,
      });
    });

    await page.goto('/#/review');
    const panel = page.locator('#review-content .state-panel-error');
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole('heading', { level: 2, name: 'Feedback could not be loaded' }),
    ).toBeFocused();
    await expectNoAxeViolations(page);

    await panel.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'No feedback yet' })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.goto('/#/review?event=evt-seed-004');
    await expect(
      page.getByRole('heading', { level: 2, name: 'No feedback for this event yet' }),
    ).toBeVisible();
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

test.describe('Reduced motion and zoom/reflow', () => {
  test('prefers-reduced-motion disables decorative animations and keeps pages accessible', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/home');
    await expect(page.locator('#api-status')).toContainText('API connected');
    const animations = await page.evaluate(() => {
      const blob = document.querySelector('.aurora-blob');
      const word = document.querySelector('.blur-word');
      const float = document.querySelector('.hero-float');
      return {
        blob: blob === null ? null : getComputedStyle(blob).animationName,
        word: word === null ? null : getComputedStyle(word).animationName,
        float: float === null ? null : getComputedStyle(float).animationName,
      };
    });
    expect(animations).toEqual({ blob: 'none', word: 'none', float: 'none' });
    await expectNoAxeViolations(page);

    await page.goto('/#/events');
    await expect(page.locator('article.event-row')).toHaveCount(4);
    await expectNoAxeViolations(page);
  });

  test('mobile hamburger menu has no axe violations when expanded', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 800 } });
    const page = await context.newPage();
    try {
      await page.goto('/#/home');
      await page.getByRole('button', { name: 'Open menu' }).click();
      await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
      await expectNoAxeViolations(page);
    } finally {
      await context.close();
    }
  });

  test('200% zoom equivalent viewport reflows without overflow or axe violations', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 640, height: 360 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    try {
      for (const route of ['#/home', '#/events', '#/feedback', '#/review', '#/missing-page']) {
        await page.goto(`/${route}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${route} overflow at 200% zoom`).toBeLessThanOrEqual(0);
        await expectNoAxeViolations(page);
      }
    } finally {
      await context.close();
    }
  });
});
