import { expect, test } from '@playwright/test';

test.describe('Level 1 home, navigation, and events', () => {
  test('home page shows title, purpose, sample-data notice, and active Home nav', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Event Feedback Management System');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Event Feedback Management System' }),
    ).toBeVisible();
    await expect(page.getByText('Collect honest attendee feedback for every event')).toBeVisible();
    await expect(
      page.getByText(/Level 1 preview: pages use fictional sample events/),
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
  });

  test('primary navigation switches pages with focus and accessible active state', async ({
    page,
  }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });

    await nav.getByRole('link', { name: 'Events' }).click();
    await expect(page).toHaveURL(/#\/events$/);
    await expect(page).toHaveTitle('Events | Event Feedback Management System');
    await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeFocused();
    await expect(nav.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.locator('#route-announcer')).toHaveText(
      'Events | Event Feedback Management System loaded.',
    );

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

  test('events page lists fictional sample events with feedback actions', async ({ page }) => {
    await page.goto('/#/events');

    await expect(page).toHaveTitle('Events | Event Feedback Management System');
    await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeVisible();
    await expect(page.getByText(/Sample data only: every event below is fictional/)).toBeVisible();

    const cards = page.locator('article.event-card');
    await expect(cards).toHaveCount(4);
    await expect(
      cards.first().getByRole('heading', { level: 2, name: 'Community Tech Meetup' }),
    ).toBeVisible();
    await expect(cards.first().locator('time')).toHaveAttribute('datetime', '2027-01-15');
    await expect(cards.first().getByText('Sample event')).toBeVisible();
    await expect(page.getByRole('link', { name: /Give feedback for / })).toHaveCount(4);

    await cards
      .nth(1)
      .getByRole('link', { name: 'Give feedback for Campus Web Dev Workshop' })
      .click();
    await expect(page).toHaveURL(/#\/feedback\?event=evt-seed-002$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Share your feedback' }),
    ).toBeVisible();
    await expect(page.locator('#feedback-event')).toHaveValue('evt-seed-002');
  });
});
