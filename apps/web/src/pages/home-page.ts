import { el } from '../lib/dom';
import { fetchApiInfo, fetchHealth } from '../services/api';

type StatusState = 'ok' | 'error';

function setStatus(element: HTMLParagraphElement, message: string, state: StatusState): void {
  element.textContent = message;
  element.dataset.state = state;
}

async function refreshApiStatus(
  apiStatus: HTMLParagraphElement,
  healthStatus: HTMLParagraphElement,
): Promise<void> {
  try {
    const [info, health] = await Promise.all([fetchApiInfo(), fetchHealth()]);
    setStatus(apiStatus, `API connected: ${info.name} (v${info.version}).`, 'ok');
    setStatus(
      healthStatus,
      health.status === 'ok' ? 'API health: ready.' : 'API health: unavailable.',
      health.status === 'ok' ? 'ok' : 'error',
    );
  } catch {
    setStatus(
      apiStatus,
      'Unable to reach the API. Check that the backend is running, then reload this page.',
      'error',
    );
    setStatus(healthStatus, 'API health: not verified.', 'error');
  }
}

function createStatusPanel(): HTMLElement {
  const apiStatus = el('p', {
    className: 'status-line',
    attrs: { id: 'api-status', role: 'status', 'aria-live': 'polite' },
    text: 'Checking API connection…',
  });
  const healthStatus = el('p', {
    className: 'status-line',
    attrs: { id: 'health-status', role: 'status', 'aria-live': 'polite' },
    text: 'Checking API health…',
  });

  void refreshApiStatus(apiStatus, healthStatus);

  return el(
    'section',
    { className: 'status-panel', attrs: { 'aria-labelledby': 'status-heading' } },
    [
      el('h2', { text: 'Application status', attrs: { id: 'status-heading' } }),
      apiStatus,
      healthStatus,
    ],
  );
}

function renderStep(number: string, title: string, body: string): HTMLElement {
  return el('li', { className: 'step' }, [
    el('span', { className: 'step-number', text: number, attrs: { 'aria-hidden': 'true' } }),
    el('h3', { text: title }),
    el('p', { text: body }),
  ]);
}

export function renderHomePage(): HTMLElement {
  return el('div', { className: 'page page-home' }, [
    el('section', { className: 'home-hero', attrs: { 'aria-labelledby': 'home-title' } }, [
      el('div', { className: 'home-hero-title' }, [
        el('p', { className: 'kicker', text: 'A teaching project · Local demo edition' }),
        el(
          'h1',
          {
            text: 'Event Feedback Management System',
            attrs: { id: 'home-title', tabindex: '-1' },
          },
          [],
        ),
      ]),
      el('div', { className: 'home-hero-aside' }, [
        el('p', {
          className: 'lead',
          text: 'Collect honest attendee feedback for every event, then read it back in one clear place. The pages, API, and SQLite database now work together end to end on this machine.',
        }),
        el('div', { className: 'button-row' }, [
          el('a', {
            className: 'button button-primary',
            text: 'Browse events',
            attrs: { href: '#/events' },
          }),
          el('a', {
            className: 'button button-quiet',
            text: 'Share feedback',
            attrs: { href: '#/feedback' },
          }),
        ]),
        el('p', {
          className: 'note home-note',
          text: 'Local demo edition: events are fictional sample data. Feedback you submit is stored in this local database and shown on the Review page.',
        }),
      ]),
    ]),
    el('section', { className: 'home-section', attrs: { 'aria-labelledby': 'how-heading' } }, [
      el('h2', { text: 'How it works', attrs: { id: 'how-heading' } }),
      el('ol', { className: 'steps', attrs: { role: 'list' } }, [
        renderStep(
          '01',
          'Browse the sample events',
          'Four fictional events are seeded into the local database, each with a date, a short description and a direct way to give feedback.',
        ),
        renderStep(
          '02',
          'Write your feedback',
          'Pick the event, score it from 1 to 5 and leave a comment. The form checks your entries, then the API saves them.',
        ),
        renderStep(
          '03',
          'Review saved responses',
          'Every saved response appears on the Review page, newest first, with its event, rating, comment and submission time.',
        ),
      ]),
    ]),
    el(
      'section',
      { className: 'home-section home-about', attrs: { 'aria-labelledby': 'about-heading' } },
      [
        el('h2', { text: 'About this project', attrs: { id: 'about-heading' } }),
        el('div', {}, [
          el('p', {
            text: 'The MVP lets an attendee leave feedback for an event and lets an organizer review saved responses. The frontend, Express API, shared contracts and SQLite storage are connected. Reviewer access control and hosting for production are still open owner decisions, so this build runs as a local demo only.',
          }),
          el('p', {}, [
            el('a', { text: 'Review saved feedback', attrs: { href: '#/review' } }),
            ' or ',
            el('a', { text: 'share your feedback', attrs: { href: '#/feedback' } }),
            ' to try the full flow.',
          ]),
          createStatusPanel(),
        ]),
      ],
    ),
  ]);
}
