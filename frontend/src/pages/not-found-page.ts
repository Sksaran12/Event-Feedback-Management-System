import { icon } from '../components/icons';
import { el } from '../lib/dom';

export function renderNotFoundPage(): HTMLElement {
  return el('div', { className: 'page page-not-found' }, [
    el(
      'section',
      { className: 'not-found-card', attrs: { 'aria-labelledby': 'not-found-title' } },
      [
        el('span', { className: 'not-found-icon', attrs: { 'aria-hidden': 'true' } }, [
          icon('Compass'),
        ]),
        el('p', { className: 'kicker', text: 'Page not found' }),
        el('h1', {
          text: 'We could not find that page',
          attrs: { id: 'not-found-title', tabindex: '-1' },
        }),
        el('p', {
          className: 'lead',
          text: 'The address may be mistyped, or the page may not exist yet. Use the links below to get back on track.',
        }),
        el('div', { className: 'button-row' }, [
          el('a', { className: 'button button-primary', attrs: { href: '#/home' } }, [
            icon('House'),
            'Go to Home',
          ]),
          el('a', { className: 'button button-quiet', attrs: { href: '#/events' } }, [
            icon('CalendarDays'),
            'Browse events',
          ]),
        ]),
      ],
    ),
  ]);
}
