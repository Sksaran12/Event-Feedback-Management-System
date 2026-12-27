import { el } from '../lib/dom';
import { icon } from './icons';

/** Polite loading indicator announced by assistive technology. */
export function renderLoadingPanel(message: string): HTMLElement {
  return el(
    'div',
    {
      className: 'state-panel state-panel-loading',
      attrs: { role: 'status', 'aria-live': 'polite' },
    },
    [
      el('span', { className: 'loading-mark', attrs: { 'aria-hidden': 'true' } }),
      el('p', { className: 'state-panel-text', text: message }),
    ],
  );
}

export interface ErrorPanelOptions {
  readonly title: string;
  readonly message: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
}

/**
 * Error panel with an optional retry action. The heading is programmatically
 * focusable so callers can move focus to the message after a failed load.
 */
export function renderErrorPanel(options: ErrorPanelOptions): HTMLElement {
  const body = el('div', { className: 'state-panel-body' }, [
    el('h2', {
      className: 'state-panel-title',
      text: options.title,
      attrs: { tabindex: '-1' },
    }),
    el('p', { className: 'state-panel-text', text: options.message }),
  ]);
  if (options.onRetry !== undefined) {
    body.append(
      el(
        'button',
        {
          className: 'button button-primary',
          attrs: { type: 'button', 'data-action': 'retry' },
        },
        [icon('RotateCcw'), options.retryLabel ?? 'Try again'],
      ),
    );
  }
  const panel = el(
    'section',
    { className: 'state-panel state-panel-error', attrs: { role: 'alert' } },
    [
      el('span', { className: 'state-panel-icon', attrs: { 'aria-hidden': 'true' } }, [
        icon('CircleAlert'),
      ]),
      body,
    ],
  );
  if (options.onRetry !== undefined) {
    const retry = options.onRetry;
    panel
      .querySelector<HTMLButtonElement>('button[data-action="retry"]')
      ?.addEventListener('click', retry);
  }
  return panel;
}

/** Moves focus to an error panel heading so screen reader users hear it. */
export function focusPanelHeading(panel: HTMLElement): void {
  panel.querySelector<HTMLElement>('.state-panel-title')?.focus();
}
