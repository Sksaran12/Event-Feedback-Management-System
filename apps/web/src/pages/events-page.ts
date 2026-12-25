import { formatEventDate, listSampleEvents, type SampleEvent } from '../data/sample-events';
import { el } from '../lib/dom';
import { buildFeedbackHash } from '../router';

export type EventsViewState =
  { readonly kind: 'empty' } | { readonly kind: 'list'; readonly events: readonly SampleEvent[] };

export function getEventsViewState(events: readonly SampleEvent[]): EventsViewState {
  return events.length === 0 ? { kind: 'empty' } : { kind: 'list', events };
}

function renderEventCard(event: SampleEvent): HTMLElement {
  const titleId = `event-title-${event.id}`;
  return el('article', { className: 'card event-card', attrs: { 'aria-labelledby': titleId } }, [
    el('div', { className: 'event-card-header' }, [
      el('p', { className: 'badge', text: 'Sample event' }),
      el('h2', { text: event.title, attrs: { id: titleId } }),
    ]),
    el('p', { className: 'event-date' }, [
      el('span', { text: 'Date: ' }),
      el('time', { text: formatEventDate(event.eventDate), attrs: { datetime: event.eventDate } }),
    ]),
    el('p', { className: 'event-description', text: event.description }),
    el('a', {
      className: 'button button-primary',
      text: 'Give feedback',
      attrs: {
        href: buildFeedbackHash(event.id),
        'aria-label': `Give feedback for ${event.title}`,
      },
    }),
  ]);
}

export function renderEventsPage(events: readonly SampleEvent[] = listSampleEvents()): HTMLElement {
  const viewState = getEventsViewState(events);

  const content: HTMLElement[] = [
    el('p', { className: 'eyebrow', text: 'Sample events' }),
    el('h1', { text: 'Events', attrs: { id: 'events-title', tabindex: '-1' } }),
    el('p', {
      className: 'lead',
      text: 'Choose an event to give feedback on. These fictional sample events are here so you can try the flow before the real event list is available.',
    }),
    el('p', {
      className: 'notice notice-info',
      text: 'Sample data only: every event below is fictional and none is stored in a database yet.',
    }),
  ];

  if (viewState.kind === 'empty') {
    content.push(
      el(
        'section',
        { className: 'card empty-state', attrs: { 'aria-labelledby': 'events-empty-title' } },
        [
          el('h2', { text: 'No sample events available', attrs: { id: 'events-empty-title' } }),
          el('p', {
            text: 'There are no events to show right now. Return to the home page or check again later.',
          }),
          el('a', {
            className: 'button button-secondary',
            text: 'Back to Home',
            attrs: { href: '#/home' },
          }),
        ],
      ),
    );
  } else {
    content.push(
      el(
        'div',
        { className: 'event-grid' },
        viewState.events.map((event) => renderEventCard(event)),
      ),
      el('p', { className: 'section-copy' }, [
        el('span', { text: 'Have feedback for an event not listed here? ' }),
        el('a', { text: 'Open the feedback form', attrs: { href: '#/feedback' } }),
        el('span', { text: ' and choose from the available events.' }),
      ]),
    );
  }

  return el('div', { className: 'page page-events' }, [
    el('section', { attrs: { 'aria-labelledby': 'events-title' } }, content),
  ]);
}
