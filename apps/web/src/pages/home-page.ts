import { renderBlurText } from '../components/blur-text';
import { icon, type IconName } from '../components/icons';
import { el, runAfterPageLoad } from '../lib/dom';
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

  runAfterPageLoad(() => {
    void refreshApiStatus(apiStatus, healthStatus);
  });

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

function renderStep(
  number: string,
  iconName: IconName,
  title: string,
  body: string,
  delayMs: number,
): HTMLElement {
  return el(
    'li',
    {
      className: 'step step-card',
      attrs: {
        'data-spotlight': '',
        'data-reveal': '',
        style: `--reveal-delay: ${delayMs}ms`,
      },
    },
    [
      el('div', { className: 'step-top' }, [
        el('span', { className: 'step-icon', attrs: { 'aria-hidden': 'true' } }, [icon(iconName)]),
        el('span', {
          className: 'step-number',
          text: number,
          attrs: { 'aria-hidden': 'true' },
        }),
      ]),
      el('h3', { text: title }),
      el('p', { text: body }),
    ],
  );
}

function renderHighlight(iconName: IconName, text: string): HTMLElement {
  return el('li', { className: 'highlight-chip' }, [icon(iconName), text]);
}

export function renderHomePage(): HTMLElement {
  return el('div', { className: 'page page-home' }, [
    el('section', { className: 'hero', attrs: { 'aria-labelledby': 'home-title' } }, [
      el('div', { className: 'hero-backdrop', attrs: { 'aria-hidden': 'true' } }, [
        el('span', { className: 'aurora-blob aurora-blob-1' }),
        el('span', { className: 'aurora-blob aurora-blob-2' }),
        el('span', { className: 'aurora-blob aurora-blob-3' }),
      ]),
      el('div', { className: 'hero-copy' }, [
        el('p', { className: 'eyebrow', text: 'Event feedback platform · Local demo' }),
        renderBlurText('h1', {
          text: 'Event Feedback Management System',
          id: 'home-title',
          className: 'hero-title',
          focusable: true,
        }),
        el('p', {
          className: 'lead hero-lead',
          text: 'Collect honest attendee feedback for every event, then read it back in a clear, organized place.',
        }),
        el('div', { className: 'button-row hero-actions' }, [
          el('a', { className: 'button button-primary', attrs: { href: '#/events' } }, [
            icon('CalendarDays'),
            'Browse events',
          ]),
          el('a', { className: 'button button-quiet', attrs: { href: '#/feedback' } }, [
            icon('MessageSquarePlus'),
            'Share feedback',
          ]),
        ]),
        el('ul', { className: 'hero-highlights', attrs: { 'aria-label': 'Key details' } }, [
          renderHighlight('ShieldCheck', 'No personal details needed'),
          renderHighlight('Database', 'Stored in the local demo database'),
          renderHighlight('MessageSquareText', '1–1,000 character comments'),
        ]),
        el('p', {
          className: 'note home-note',
          text: 'Local demo edition: events are fictional sample data. Feedback you submit is stored in this local database and shown on the Review page.',
        }),
      ]),
      el('div', { className: 'hero-visual', attrs: { 'data-reveal': '' } }, [
        el('figure', { className: 'hero-media' }, [
          el('img', {
            className: 'hero-media-img',
            attrs: {
              src: '/images/events/community-tech-meetup.webp',
              alt: '',
              width: '1200',
              height: '675',
              decoding: 'async',
            },
          }),
          el('span', { className: 'hero-tag' }, [
            icon('Sparkles'),
            'Sample event · Community Tech Meetup',
          ]),
          el('div', { className: 'hero-float' }, [
            el('span', { className: 'hero-float-icon', attrs: { 'aria-hidden': 'true' } }, [
              icon('Star'),
            ]),
            el('span', { className: 'hero-float-text' }, [
              el('strong', { text: 'Rate 1–5, add a comment' }),
              el('span', { text: 'Simple, structured feedback in seconds' }),
            ]),
          ]),
        ]),
      ]),
    ]),
    el('section', { className: 'home-section', attrs: { 'aria-labelledby': 'how-heading' } }, [
      el('div', { className: 'section-head' }, [
        el('p', { className: 'eyebrow', text: 'Workflow' }),
        el('h2', { text: 'How it works', attrs: { id: 'how-heading' } }),
        el('p', {
          className: 'section-lead',
          text: 'Three steps from event to insight — no account required.',
        }),
      ]),
      el('ol', { className: 'steps', attrs: { role: 'list' } }, [
        renderStep(
          '01',
          'CalendarDays',
          'Browse sample events',
          'Pick from four fictional events, each with a date and a short overview.',
          0,
        ),
        renderStep(
          '02',
          'MessageSquarePlus',
          'Share your feedback',
          'Choose the event, rate it from 1 to 5 and leave a comment.',
          70,
        ),
        renderStep(
          '03',
          'ClipboardCheck',
          'Review saved responses',
          'Read every saved response newest first, with its rating, comment and time.',
          140,
        ),
      ]),
    ]),
    el(
      'section',
      {
        className: 'home-section home-about',
        attrs: { 'aria-labelledby': 'about-heading' },
      },
      [
        el('div', { className: 'section-head' }, [
          el('p', { className: 'eyebrow', text: 'About' }),
          el('h2', { text: 'About this project', attrs: { id: 'about-heading' } }),
        ]),
        el('div', { className: 'home-about-grid' }, [
          el('div', { className: 'about-card', attrs: { 'data-reveal': '' } }, [
            el('p', {
              text: 'A small full-stack teaching project: attendees leave feedback for an event, then organizers read saved responses in one place. Reviewer access control and production hosting are still open owner decisions, so this build runs as a local demo only.',
            }),
            el('div', { className: 'button-row about-actions' }, [
              el('a', { className: 'button button-primary', attrs: { href: '#/feedback' } }, [
                icon('MessageSquarePlus'),
                'Share feedback',
              ]),
              el('a', { className: 'button button-quiet', attrs: { href: '#/review' } }, [
                icon('ListChecks'),
                'Review saved feedback',
              ]),
            ]),
          ]),
          createStatusPanel(),
        ]),
      ],
    ),
  ]);
}
