import type { Event } from '@event-feedback/contracts';
import { icon } from '../components/icons';
import { focusPanelHeading, renderErrorPanel, renderLoadingPanel } from '../components/states';
import { el, runAfterPageLoad, type Child } from '../lib/dom';
import { formatEventDate } from '../lib/format';
import { buildFeedbackHash } from '../router';
import { errorMessage, fetchEvents } from '../services/api';

export type EventsViewState =
  { readonly kind: 'empty' } | { readonly kind: 'list'; readonly events: readonly Event[] };

const EVENT_IMAGES: Readonly<Record<string, string>> = {
  'evt-seed-001': '/images/events/community-tech-meetup.webp',
  'evt-seed-002': '/images/events/campus-web-dev-workshop.webp',
  'evt-seed-003': '/images/events/open-source-contribution-day.webp',
  'evt-seed-004': '/images/events/design-systems-roundtable.webp',
};

const FALLBACK_EVENT_IMAGE = '/images/events/community-tech-meetup.webp';

export function getEventsViewState(events: readonly Event[]): EventsViewState {
  return events.length === 0 ? { kind: 'empty' } : { kind: 'list', events };
}

function eventImage(event: Event): string {
  return EVENT_IMAGES[event.id] ?? FALLBACK_EVENT_IMAGE;
}

function renderEventRow(event: Event, index: number): HTMLElement {
  const titleId = `event-title-${event.id}`;
  const dateLine =
    event.eventDate === null
      ? el('p', { className: 'event-date', text: 'Date to be announced' })
      : el('p', { className: 'event-date' }, [
          icon('CalendarDays'),
          el('span', { className: 'visually-hidden', text: 'Date: ' }),
          el('time', {
            text: formatEventDate(event.eventDate),
            attrs: { datetime: event.eventDate },
          }),
        ]);

  const body: Child[] = [el('h2', { text: event.title, attrs: { id: titleId, tabindex: '-1' } })];
  if (event.description !== null && event.description.trim() !== '') {
    body.push(el('p', { text: event.description }));
  }
  body.push(
    el('div', { className: 'event-footer' }, [
      el(
        'a',
        {
          className: 'event-action',
          attrs: {
            href: buildFeedbackHash(event.id),
            'aria-label': `Give feedback for ${event.title}`,
          },
        },
        ['Give feedback', icon('ArrowRight')],
      ),
    ]),
  );

  return el(
    'article',
    {
      className: 'event-row',
      attrs: {
        'aria-labelledby': titleId,
        'data-spotlight': '',
        'data-reveal': '',
        style: `--reveal-delay: ${Math.min(index, 5) * 60}ms`,
      },
    },
    [
      el('figure', { className: 'event-cover' }, [
        el('img', {
          attrs: {
            src: eventImage(event),
            alt: '',
            width: '1200',
            height: '675',
            decoding: 'async',
          },
        }),
        el('div', { className: 'event-when' }, [
          el('p', { className: 'kicker', text: 'Sample event' }),
          dateLine,
        ]),
      ]),
      el('div', { className: 'event-body' }, body),
    ],
  );
}

function renderEventsContent(
  events: readonly Event[],
  focusHeading: boolean,
): { nodes: HTMLElement[]; focusTarget: HTMLElement | null } {
  const viewState = getEventsViewState(events);
  if (viewState.kind === 'empty') {
    const heading = el('h2', {
      text: 'No events available yet',
      attrs: { id: 'events-empty-title', tabindex: '-1' },
    });
    const section = el(
      'section',
      { className: 'empty-state', attrs: { 'aria-labelledby': 'events-empty-title' } },
      [
        el('span', { className: 'empty-icon', attrs: { 'aria-hidden': 'true' } }, [
          icon('CalendarX'),
        ]),
        heading,
        el('p', {
          text: 'No events have been stored yet. Return to the home page or check again later.',
        }),
        el('a', { className: 'button button-quiet', attrs: { href: '#/home' } }, [
          icon('House'),
          'Back to Home',
        ]),
      ],
    );
    return { nodes: [section], focusTarget: focusHeading ? heading : null };
  }

  const list = el(
    'div',
    { className: 'event-list', attrs: { id: 'events-list' } },
    viewState.events.map((event, index) => renderEventRow(event, index)),
  );
  const foot = el('p', { className: 'events-foot' }, [
    el('span', { text: 'Have feedback for an event not listed here? ' }),
    el('a', { text: 'Open the feedback form', attrs: { href: '#/feedback' } }),
    el('span', { text: ' and choose from the available events.' }),
  ]);
  const firstHeading = list.querySelector<HTMLElement>('h2');
  return { nodes: [list, foot], focusTarget: focusHeading ? firstHeading : null };
}

/**
 * Events page: loads stored events from `GET /api/events` and renders loading,
 * error (with retry), empty, and list states. Async updates are ignored once
 * the page has been detached (stale-render guard).
 */
export function renderEventsPage(loadEvents: () => Promise<Event[]> = fetchEvents): HTMLElement {
  const countLabel = el('span', {
    className: 'events-count',
    text: 'Loading events…',
    attrs: { id: 'events-count' },
  });
  const content = el('div', {
    className: 'events-content',
    attrs: { id: 'events-content', 'aria-busy': 'true' },
  });

  const page = el('div', { className: 'page page-events' }, [
    el('section', { attrs: { 'aria-labelledby': 'events-title' } }, [
      el('header', { className: 'events-head' }, [
        el('div', {}, [
          el('p', { className: 'kicker' }, [countLabel]),
          el('h1', { text: 'Events', attrs: { id: 'events-title', tabindex: '-1' } }),
        ]),
        el('p', {
          className: 'lead',
          text: 'Pick an event to give feedback on. Every event below is fictional sample data from the local demo database.',
        }),
      ]),
      el('p', {
        className: 'note events-note',
        text: 'Fictional sample data only — every event listed here is a seeded sample event, not a real event.',
      }),
      content,
    ]),
  ]);

  async function load(focusAfterLoad: boolean): Promise<void> {
    content.setAttribute('aria-busy', 'true');
    content.replaceChildren(renderLoadingPanel('Loading events…'));
    countLabel.textContent = 'Loading events…';
    try {
      const events = await loadEvents();
      if (!page.isConnected) {
        return;
      }
      content.setAttribute('aria-busy', 'false');
      countLabel.textContent = events.length === 1 ? '1 event' : `${events.length} events`;
      const { nodes, focusTarget } = renderEventsContent(events, focusAfterLoad);
      content.replaceChildren(...nodes);
      focusTarget?.focus();
    } catch (error) {
      if (!page.isConnected) {
        return;
      }
      content.setAttribute('aria-busy', 'false');
      countLabel.textContent = 'Events unavailable';
      const panel = renderErrorPanel({
        title: 'Events could not be loaded',
        message: errorMessage(error, 'We could not load the events list. Please try again.'),
        retryLabel: 'Try again',
        onRetry: () => {
          void load(true);
        },
      });
      content.replaceChildren(panel);
      focusPanelHeading(panel);
    }
  }

  runAfterPageLoad(() => {
    void load(false);
  });
  return page;
}
