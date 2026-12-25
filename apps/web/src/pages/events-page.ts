import { formatEventDate, listSampleEvents, type SampleEvent } from '../data/sample-events';
import { el } from '../lib/dom';
import { buildFeedbackHash } from '../router';

export type EventsViewState =
  { readonly kind: 'empty' } | { readonly kind: 'list'; readonly events: readonly SampleEvent[] };

export function getEventsViewState(events: readonly SampleEvent[]): EventsViewState {
  return events.length === 0 ? { kind: 'empty' } : { kind: 'list', events };
}

function renderEventRow(event: SampleEvent): HTMLElement {
  const titleId = `event-title-${event.id}`;
  return el('article', { className: 'event-row', attrs: { 'aria-labelledby': titleId } }, [
    el('div', { className: 'event-when' }, [
      el('p', { className: 'kicker', text: 'Sample event' }),
      el('p', { className: 'event-date' }, [
        el('span', { className: 'visually-hidden', text: 'Date: ' }),
        el('time', {
          text: formatEventDate(event.eventDate),
          attrs: { datetime: event.eventDate },
        }),
      ]),
    ]),
    el('div', { className: 'event-body' }, [
      el('h2', { text: event.title, attrs: { id: titleId } }),
      el('p', { text: event.description }),
    ]),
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

export function renderEventsPage(events: readonly SampleEvent[] = listSampleEvents()): HTMLElement {
  const viewState = getEventsViewState(events);
  const count = events.length === 1 ? '1 fictional entry' : `${events.length} fictional entries`;

  const content: HTMLElement[] = [
    el('header', { className: 'events-head' }, [
      el('div', {}, [
        el('p', { className: 'kicker', text: `Sample events · ${count}` }),
        el('h1', { text: 'Events', attrs: { id: 'events-title', tabindex: '-1' } }),
      ]),
      el('p', {
        className: 'lead',
        text: 'Pick an event to give feedback on. Everything listed here is fictional sample data, written to let you try the flow before the real event list arrives at Level 2.',
      }),
    ]),
    el('p', {
      className: 'note',
      text: 'Fictional sample data only — no event below is stored in a database.',
    }),
  ];

  if (viewState.kind === 'empty') {
    content.push(
      el(
        'section',
        { className: 'empty-state', attrs: { 'aria-labelledby': 'events-empty-title' } },
        [
          el('h2', { text: 'No sample events available', attrs: { id: 'events-empty-title' } }),
          el('p', {
            text: 'There are no events to show right now. Return to the home page or check again later.',
          }),
          el('a', {
            className: 'button button-quiet',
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
        { className: 'event-list' },
        viewState.events.map((event) => renderEventRow(event)),
      ),
      el('p', { className: 'events-foot' }, [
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
