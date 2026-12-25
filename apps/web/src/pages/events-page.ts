import type { Event } from '@event-feedback/contracts';
import { focusPanelHeading, renderErrorPanel, renderLoadingPanel } from '../components/states';
import { el } from '../lib/dom';
import { formatEventDate } from '../lib/format';
import { buildFeedbackHash } from '../router';
import { errorMessage, fetchEvents } from '../services/api';

export type EventsViewState =
  { readonly kind: 'empty' } | { readonly kind: 'list'; readonly events: readonly Event[] };

export function getEventsViewState(events: readonly Event[]): EventsViewState {
  return events.length === 0 ? { kind: 'empty' } : { kind: 'list', events };
}

function renderEventRow(event: Event): HTMLElement {
  const titleId = `event-title-${event.id}`;
  const dateLine =
    event.eventDate === null
      ? el('p', { className: 'event-date', text: 'Date to be announced' })
      : el('p', { className: 'event-date' }, [
          el('span', { className: 'visually-hidden', text: 'Date: ' }),
          el('time', {
            text: formatEventDate(event.eventDate),
            attrs: { datetime: event.eventDate },
          }),
        ]);

  const body: HTMLElement[] = [
    el('h2', { text: event.title, attrs: { id: titleId, tabindex: '-1' } }),
  ];
  if (event.description !== null && event.description.trim() !== '') {
    body.push(el('p', { text: event.description }));
  }

  return el('article', { className: 'event-row', attrs: { 'aria-labelledby': titleId } }, [
    el('div', { className: 'event-when' }, [
      el('p', { className: 'kicker', text: 'Sample event' }),
      dateLine,
    ]),
    el('div', { className: 'event-body' }, body),
    el(
      'a',
      {
        className: 'event-action',
        attrs: {
          href: buildFeedbackHash(event.id),
          'aria-label': `Give feedback for ${event.title}`,
        },
      },
      [
        el('span', { text: 'Give feedback' }),
        el('span', {
          className: 'event-action-arrow',
          text: '→',
          attrs: { 'aria-hidden': 'true' },
        }),
      ],
    ),
  ]);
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
        heading,
        el('p', {
          text: 'No events have been stored yet. Return to the home page or check again later.',
        }),
        el('a', {
          className: 'button button-quiet',
          text: 'Back to Home',
          attrs: { href: '#/home' },
        }),
      ],
    );
    return { nodes: [section], focusTarget: focusHeading ? heading : null };
  }

  const list = el(
    'div',
    { className: 'event-list', attrs: { id: 'events-list' } },
    viewState.events.map((event) => renderEventRow(event)),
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
          text: 'Pick an event to give feedback on. This list is loaded from the feedback API and stored in the local database.',
        }),
      ]),
      el('p', {
        className: 'note',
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

  void load(false);
  return page;
}
