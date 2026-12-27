import { expect, test } from '@playwright/test';
import { errorEnvelope } from '../support/e2e-helpers';

test.describe('home, navigation, and events', () => {
  test('home page shows title, purpose, fictional-data notice, and active Home nav', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Event Feedback Management System');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Event Feedback Management System' }),
    ).toBeVisible();
    await expect(page.getByText('Collect honest attendee feedback for every event')).toBeVisible();
    await expect(
      page.getByText(/Local demo edition: events are fictional sample data/),
    ).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Events' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(nav.getByRole('link', { name: 'Feedback' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(nav.getByRole('link', { name: 'Review' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('primary navigation switches pages with focus and accessible active state', async ({
    page,
  }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    const announcer = page.locator('#route-announcer');

    await nav.getByRole('link', { name: 'Events' }).click();
    await expect(page).toHaveURL(/#\/events$/);
    await expect(page).toHaveTitle('Events | Event Feedback Management System');
    await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(announcer).toHaveText('Events | Event Feedback Management System loaded.');

    await nav.getByRole('link', { name: 'Feedback' }).click();
    await expect(page).toHaveURL(/#\/feedback$/);
    await expect(page).toHaveTitle('Feedback | Event Feedback Management System');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Share your feedback' }),
    ).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Feedback' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await nav.getByRole('link', { name: 'Review' }).click();
    await expect(page).toHaveURL(/#\/review$/);
    await expect(page).toHaveTitle('Review feedback | Event Feedback Management System');
    await expect(page.getByRole('heading', { level: 1, name: 'Review feedback' })).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Review' })).toHaveAttribute('aria-current', 'page');
    await expect(announcer).toHaveText(
      'Review feedback | Event Feedback Management System loaded.',
    );

    await nav.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL(/#\/home$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Event Feedback Management System' }),
    ).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  test('unknown hash routes show an accessible not-found page', async ({ page }) => {
    await page.goto('/#/not-a-page');

    await expect(page).toHaveTitle('Page not found | Event Feedback Management System');
    await expect(
      page.getByRole('heading', { level: 1, name: 'We could not find that page' }),
    ).toBeVisible();
    await expect(page.locator('a[data-route][aria-current="page"]')).toHaveCount(0);

    await page.getByRole('link', { name: 'Go to Home' }).click();
    await expect(page).toHaveURL(/#\/home$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Event Feedback Management System' }),
    ).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Home' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  test('events page lists stored events from the API with feedback actions', async ({ page }) => {
    await page.goto('/#/events');

    await expect(page).toHaveTitle('Events | Event Feedback Management System');
    await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeVisible();
    await expect(page.getByText(/Fictional sample data only/)).toBeVisible();
    await expect(page.locator('#events-count')).toHaveText('4 events');

    const rows = page.locator('article.event-row');
    await expect(rows).toHaveCount(4);
    await expect(
      rows.first().getByRole('heading', { level: 2, name: 'Community Tech Meetup' }),
    ).toBeVisible();
    await expect(rows.first().locator('time')).toHaveAttribute('datetime', '2027-01-15');
    await expect(rows.first().getByText('Sample event')).toBeVisible();
    await expect(page.getByRole('link', { name: /Give feedback for / })).toHaveCount(4);
    await expect(page.locator('#events-content')).toHaveAttribute('aria-busy', 'false');

    await rows
      .nth(1)
      .getByRole('link', { name: 'Give feedback for Campus Web Dev Workshop' })
      .click();
    await expect(page).toHaveURL(/#\/feedback\?event=evt-seed-002$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Share your feedback' }),
    ).toBeVisible();
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-002');
  });

  test('events page shows loading, error with retry, and recovers', async ({ page }) => {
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

    await page.goto('/#/events');

    // Loading state is announced before the failing request completes.
    await expect(page.locator('#events-content .state-panel-loading')).toContainText(
      'Loading events…',
    );

    const panel = page.locator('#events-content .state-panel-error');
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole('heading', { level: 2, name: 'Events could not be loaded' }),
    ).toBeFocused();
    await expect(panel).toContainText('The events list could not be loaded.');
    await expect(page.locator('#events-count')).toHaveText('Events unavailable');

    await panel.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('article.event-row')).toHaveCount(4);
    await expect(page.locator('#events-count')).toHaveText('4 events');
    await expect(page.locator('#events-content')).toHaveAttribute('aria-busy', 'false');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Community Tech Meetup' }),
    ).toBeFocused();
    expect(requests).toBe(2);
  });

  test('events page shows an empty state when the API returns no events', async ({ page }) => {
    await page.route('**/api/events', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ events: [] }),
      });
    });

    await page.goto('/#/events');

    await expect(
      page.getByRole('heading', { level: 2, name: 'No events available yet' }),
    ).toBeVisible();
    await expect(page.locator('#events-count')).toHaveText('0 events');
    await expect(page.getByRole('link', { name: 'Back to Home' })).toHaveAttribute(
      'href',
      '#/home',
    );
    await expect(page.locator('article.event-row')).toHaveCount(0);
  });

  test('mobile view uses a hamburger menu with keyboard dismissal', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/#/home');

    const toggle = page.locator('#nav-toggle');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-label', 'Open menu');
    await expect(nav).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-label', 'Close menu');
    await expect(nav.getByRole('link', { name: 'Events' })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await nav.getByRole('link', { name: 'Events' }).click();
    await expect(page).toHaveURL(/#\/events$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
  });
});
