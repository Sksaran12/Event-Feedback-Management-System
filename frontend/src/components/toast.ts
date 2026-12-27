import { el } from '../lib/dom';
import { icon } from './icons';

export interface SuccessToastOptions {
  readonly title: string;
  readonly message: string;
  /** Restores focus after the popup is dismissed by keyboard or pointer. */
  readonly onDismiss?: () => void;
}

/**
 * Non-blocking success popup shown after the API confirms a saved response.
 * It never steals focus from the inline receipt; dismissing it returns focus
 * to the receipt for keyboard users.
 */
export function renderSuccessToast(options: SuccessToastOptions): HTMLElement {
  const dismiss = el(
    'button',
    {
      className: 'toast-close',
      attrs: { type: 'button', 'aria-label': 'Dismiss notification' },
    },
    [icon('X')],
  );

  const toast = el(
    'div',
    {
      className: 'toast toast-success',
      attrs: {
        id: 'feedback-success-toast',
        role: 'status',
        'aria-live': 'polite',
        'aria-atomic': 'true',
      },
    },
    [
      el('span', { className: 'toast-icon', attrs: { 'aria-hidden': 'true' } }, [
        icon('CircleCheck'),
      ]),
      el('div', { className: 'toast-body' }, [
        el('p', { className: 'toast-title', text: options.title }),
        el('p', { className: 'toast-message', text: options.message }),
      ]),
      dismiss,
    ],
  );

  dismiss.addEventListener('click', () => {
    toast.remove();
    options.onDismiss?.();
  });

  return toast;
}
