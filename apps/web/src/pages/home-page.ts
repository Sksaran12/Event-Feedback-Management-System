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
    attrs: { id: 'api-status', role: 'status', 'aria-live': 'polite' },
    text: 'Checking API connection…',
  });
  const healthStatus = el('p', {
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

export function renderHomePage(): HTMLElement {
  return el('div', { className: 'page page-home' }, [
    el('section', { className: 'hero', attrs: { 'aria-labelledby': 'home-title' } }, [
      el('p', { className: 'eyebrow', text: 'Event feedback made simple' }),
      el('h1', {
        text: 'Event Feedback Management System',
        attrs: { id: 'home-title', tabindex: '-1' },
      }),
      el('p', {
        className: 'lead',
        text: 'Collect honest attendee feedback for every event and review it in one clear place. This teaching project grows one level at a time, from static pages to a persistent full-stack app.',
      }),
      el('div', { className: 'hero-actions' }, [
        el('a', {
          className: 'button button-primary',
          text: 'Browse events',
          attrs: { href: '#/events' },
        }),
        el('a', {
          className: 'button button-secondary',
          text: 'Share feedback',
          attrs: { href: '#/feedback' },
        }),
      ]),
      el('p', {
        className: 'notice notice-info',
        text: 'Level 1 preview: pages use fictional sample events and feedback checks run only in your browser. Nothing is sent or saved yet.',
      }),
    ]),
    el('section', { className: 'section', attrs: { 'aria-labelledby': 'how-heading' } }, [
      el('h2', { text: 'How it works', attrs: { id: 'how-heading' } }),
      el('ol', { className: 'steps', attrs: { role: 'list' } }, [
        el('li', { className: 'card step-card' }, [
          el('span', { className: 'step-number', text: '01', attrs: { 'aria-hidden': 'true' } }),
          el('h3', { text: 'Browse sample events' }),
          el('p', {
            text: 'Explore fictional events seeded for this demo, each with its date and a direct feedback link.',
          }),
        ]),
        el('li', { className: 'card step-card' }, [
          el('span', { className: 'step-number', text: '02', attrs: { 'aria-hidden': 'true' } }),
          el('h3', { text: 'Share your feedback' }),
          el('p', {
            text: 'Pick an event, choose a rating from 1 to 5, and add a short comment. The form checks your entries before anything else happens.',
          }),
        ]),
        el('li', { className: 'card step-card' }, [
          el('span', { className: 'step-number', text: '03', attrs: { 'aria-hidden': 'true' } }),
          el('h3', { text: 'Review responses' }),
          el('p', {
            text: 'Saved feedback and the organizer review view arrive once the backend and database levels are complete (Levels 2–4).',
          }),
        ]),
      ]),
    ]),
    el('section', { className: 'section', attrs: { 'aria-labelledby': 'about-heading' } }, [
      el('h2', { text: 'About this project', attrs: { id: 'about-heading' } }),
      el('p', {
        className: 'section-copy',
        text: 'The finished MVP lets an attendee submit feedback for an event and lets an organizer review the saved responses. Everything you see at Level 1 is sample data; real persistence and the review view are built in later levels.',
      }),
      createStatusPanel(),
    ]),
  ]);
}
