import { el } from '../lib/dom';

export function renderNotFoundPage(): HTMLElement {
  return el('div', { className: 'page page-not-found' }, [
    el('section', { attrs: { 'aria-labelledby': 'not-found-title' } }, [
      el('p', { className: 'eyebrow', text: 'Page not found' }),
      el('h1', {
        text: 'We could not find that page',
        attrs: { id: 'not-found-title', tabindex: '-1' },
      }),
      el('p', {
        className: 'lead',
        text: 'The address may be mistyped, or the page may not exist yet. Use the links below to get back on track.',
      }),
      el('div', { className: 'hero-actions' }, [
        el('a', {
          className: 'button button-primary',
          text: 'Go to Home',
          attrs: { href: '#/home' },
        }),
        el('a', {
          className: 'button button-secondary',
          text: 'Browse events',
          attrs: { href: '#/events' },
        }),
      ]),
    ]),
  ]);
}
