import {
  MAX_COMMENT_LENGTH,
  RATING_LABELS,
  RATING_VALUES,
  type Event,
  type FeedbackReceipt,
  type Rating,
} from '@event-feedback/contracts';
import { icon, type IconName } from '../components/icons';
import { focusPanelHeading, renderErrorPanel, renderLoadingPanel } from '../components/states';
import { renderSuccessToast } from '../components/toast';
import {
  validateFeedbackDraft,
  type FeedbackDraft,
  type FeedbackFieldErrors,
} from '../features/feedback/validation';
import { el, focusElementById, runAfterPageLoad, type Child } from '../lib/dom';
import { formatEventDate, formatSubmittedAt } from '../lib/format';
import { buildReviewHash } from '../router';
import { ApiError, createFeedback, errorMessage, fetchEvents } from '../services/api';

type FieldKey = keyof FeedbackFieldErrors;

const FIELD_ORDER: readonly FieldKey[] = ['eventId', 'rating', 'comment'];

const FIELD_FOCUS_IDS: Readonly<Record<FieldKey, string>> = {
  eventId: 'feedback-event',
  rating: 'feedback-rating-1',
  comment: 'feedback-comment',
};

const SUBMIT_LABEL = 'Send feedback';
const SUBMIT_PENDING_LABEL = 'Sending feedback…';

function renderBriefItem(iconName: IconName, term: string, detail: string): HTMLElement {
  return el('li', {}, [
    el('span', { className: 'brief-icon', attrs: { 'aria-hidden': 'true' } }, [icon(iconName)]),
    el('span', { className: 'brief-text' }, [
      el('strong', { text: term }),
      el('span', { text: detail }),
    ]),
  ]);
}

function ratingLabel(rating: number): string {
  return RATING_LABELS[rating as Rating] ?? 'Rated';
}

function findEventTitle(events: readonly Event[], eventId: string): string {
  return events.find((event) => event.id === eventId)?.title ?? eventId;
}

/** Maps server-reported errors onto known fields without trusting extra keys. */
function toClientFieldErrors(error: unknown): FeedbackFieldErrors | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  if (error.code === 'UNKNOWN_EVENT') {
    return { eventId: 'Select a valid event.' };
  }
  if (error.code !== 'VALIDATION_ERROR') {
    return null;
  }
  const errors: FeedbackFieldErrors = {};
  const eventId = error.fieldErrors['eventId'];
  if (eventId !== undefined) {
    errors.eventId = eventId;
  }
  const rating = error.fieldErrors['rating'];
  if (rating !== undefined) {
    errors.rating = rating;
  }
  const comment = error.fieldErrors['comment'];
  if (comment !== undefined) {
    errors.comment = comment;
  }
  return Object.keys(errors).length === 0 ? null : errors;
}

function describeSubmitError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'NETWORK_ERROR') {
      return 'We could not reach the server, so your feedback was not saved. Check your connection and try again.';
    }
    if (error.code === 'RATE_LIMITED') {
      return 'Too many submissions were sent in a short time. Wait a moment, then try again.';
    }
  }
  return 'The server could not save your feedback. Your entries are still here — try again in a moment.';
}

/**
 * Builds the interactive feedback form for the loaded events. Client validation
 * mirrors the shared contract for UX, but success is shown only after the API
 * confirms `201 Created`; failures keep the entries and offer a retry.
 */
function buildFeedbackForm(events: readonly Event[], initialEventId: string): HTMLElement {
  const allowedEventIds = events.map((event) => event.id);

  // Messages region (validation summary, pending notice, success and error panels).
  const messages = el('div', {
    className: 'form-messages',
    attrs: { id: 'feedback-messages' },
  });

  // Event select.
  const eventSelect = el('select', {
    className: 'select',
    attrs: {
      id: 'feedback-event',
      name: 'eventId',
      required: 'required',
      'aria-describedby': 'feedback-event-hint feedback-event-error',
    },
  });
  eventSelect.append(el('option', { text: 'Select an event…', attrs: { value: '' } }));
  for (const event of events) {
    eventSelect.append(
      el('option', {
        text: `${event.title} (${formatEventDate(event.eventDate)})`,
        attrs: { value: event.id },
      }),
    );
  }
  if (initialEventId !== '' && events.some((event) => event.id === initialEventId)) {
    eventSelect.value = initialEventId;
  }
  const eventError = el('p', {
    className: 'field-error',
    attrs: { id: 'feedback-event-error' },
  });
  eventError.hidden = true;

  // Rating radio group.
  const ratingInputs: HTMLInputElement[] = [];
  const ratingOptions: HTMLElement[] = [];
  for (const rating of RATING_VALUES) {
    const radioId = `feedback-rating-${rating}`;
    const radio = el('input', {
      attrs: {
        type: 'radio',
        id: radioId,
        name: 'rating',
        value: String(rating),
        required: 'required',
      },
    });
    ratingInputs.push(radio);
    ratingOptions.push(
      el('label', { className: 'rating-option', attrs: { for: radioId } }, [
        radio,
        el('span', { className: 'rating-option-text' }, [
          el('strong', { className: 'rating-num', text: String(rating) }),
          el('span', { className: 'rating-word', text: RATING_LABELS[rating] }),
        ]),
      ]),
    );
  }
  const ratingError = el('p', {
    className: 'field-error',
    attrs: { id: 'feedback-rating-error' },
  });
  ratingError.hidden = true;
  const ratingFieldset = el(
    'fieldset',
    {
      className: 'form-field rating-fieldset',
      attrs: {
        id: 'feedback-rating',
        'aria-describedby': 'feedback-rating-hint feedback-rating-error',
      },
    },
    [
      el('legend', { text: 'Rating' }),
      el('p', {
        className: 'hint',
        text: 'Choose a score from 1 (Poor) to 5 (Excellent).',
        attrs: { id: 'feedback-rating-hint' },
      }),
      el('div', { className: 'rating-options' }, ratingOptions),
      ratingError,
    ],
  );

  // Comment textarea.
  const commentCount = el('span', {
    className: 'char-count',
    text: `0 / ${MAX_COMMENT_LENGTH.toLocaleString('en-US')} characters`,
    attrs: { id: 'feedback-comment-count', 'aria-hidden': 'true' },
  });
  const commentInput = el('textarea', {
    className: 'textarea',
    attrs: {
      id: 'feedback-comment',
      name: 'comment',
      rows: '6',
      required: 'required',
      'aria-describedby': 'feedback-comment-hint feedback-comment-error',
    },
  });
  const commentError = el('p', {
    className: 'field-error',
    attrs: { id: 'feedback-comment-error' },
  });
  commentError.hidden = true;

  const fieldErrors: Readonly<Record<FieldKey, HTMLParagraphElement>> = {
    eventId: eventError,
    rating: ratingError,
    comment: commentError,
  };

  // Actions.
  const submitButton = el(
    'button',
    {
      className: 'button button-primary',
      attrs: { type: 'submit', id: 'feedback-submit' },
    },
    [icon('Send'), SUBMIT_LABEL],
  );
  const resetButton = el(
    'button',
    {
      className: 'button button-quiet',
      attrs: { type: 'button', id: 'feedback-reset' },
    },
    [icon('RotateCcw'), 'Clear form'],
  );

  const form = el(
    'form',
    {
      className: 'feedback-form',
      attrs: {
        id: 'feedback-form',
        'aria-labelledby': 'feedback-title',
        'aria-busy': 'false',
      },
    },
    [
      messages,
      el('p', { className: 'form-meta' }, [
        el('span', { text: 'Feedback form' }),
        el('span', { text: 'All fields are required' }),
      ]),
      el('div', { className: 'form-field' }, [
        el('label', { text: 'Event', attrs: { for: 'feedback-event' } }),
        el('p', {
          className: 'hint',
          text: 'Choose the event you attended.',
          attrs: { id: 'feedback-event-hint' },
        }),
        eventSelect,
        eventError,
      ]),
      ratingFieldset,
      el('div', { className: 'form-field' }, [
        el('label', { text: 'Comment', attrs: { for: 'feedback-comment' } }),
        el('p', { className: 'hint', attrs: { id: 'feedback-comment-hint' } }, [
          'Required. 1 to 1,000 characters; leading and trailing spaces are trimmed. ',
          commentCount,
        ]),
        commentInput,
        commentError,
      ]),
      el('div', { className: 'form-actions' }, [submitButton, resetButton]),
    ],
  );
  form.noValidate = true;

  let pending = false;

  function clearFieldErrors(): void {
    for (const key of FIELD_ORDER) {
      const errorElement = fieldErrors[key];
      errorElement.textContent = '';
      errorElement.hidden = true;
    }
    eventSelect.removeAttribute('aria-invalid');
    ratingFieldset.removeAttribute('aria-invalid');
    commentInput.removeAttribute('aria-invalid');
  }

  function clearMessages(): void {
    messages.replaceChildren();
  }

  function updateCounter(): void {
    const length = commentInput.value.trim().length;
    commentCount.textContent = `${length.toLocaleString('en-US')} / ${MAX_COMMENT_LENGTH.toLocaleString('en-US')} characters`;
    commentCount.dataset.over = length > MAX_COMMENT_LENGTH ? 'true' : 'false';
  }

  function readDraft(): FeedbackDraft {
    const ratingEntry = new FormData(form).get('rating');
    const rating =
      typeof ratingEntry === 'string' && ratingEntry !== '' ? Number(ratingEntry) : null;
    return { eventId: eventSelect.value, rating, comment: commentInput.value };
  }

  function setPending(next: boolean): void {
    pending = next;
    submitButton.disabled = next;
    resetButton.disabled = next;
    eventSelect.disabled = next;
    commentInput.disabled = next;
    for (const radio of ratingInputs) {
      radio.disabled = next;
    }
    submitButton.replaceChildren(icon('Send'), next ? SUBMIT_PENDING_LABEL : SUBMIT_LABEL);
    form.setAttribute('aria-busy', next ? 'true' : 'false');
  }

  function showFieldErrors(errors: FeedbackFieldErrors): void {
    for (const key of FIELD_ORDER) {
      const message = errors[key];
      const errorElement = fieldErrors[key];
      errorElement.textContent = message ?? '';
      errorElement.hidden = message === undefined;
    }
    if (errors.eventId !== undefined) {
      eventSelect.setAttribute('aria-invalid', 'true');
    }
    if (errors.rating !== undefined) {
      ratingFieldset.setAttribute('aria-invalid', 'true');
    }
    if (errors.comment !== undefined) {
      commentInput.setAttribute('aria-invalid', 'true');
    }
  }

  function showFieldErrorSummary(errors: FeedbackFieldErrors): void {
    const items: HTMLElement[] = [];
    for (const key of FIELD_ORDER) {
      const message = errors[key];
      if (message === undefined) {
        continue;
      }
      const targetId = FIELD_FOCUS_IDS[key];
      items.push(
        el('li', {}, [
          el('a', {
            text: message,
            attrs: {
              href: `#${targetId}`,
              'data-focus-target': targetId,
            },
          }),
        ]),
      );
    }

    const summary = el(
      'div',
      {
        className: 'error-summary',
        attrs: {
          id: 'feedback-error-summary',
          role: 'alert',
          tabindex: '-1',
          'aria-labelledby': 'feedback-error-summary-title',
        },
      },
      [
        el('span', { className: 'error-summary-icon', attrs: { 'aria-hidden': 'true' } }, [
          icon('CircleAlert'),
        ]),
        el('div', { className: 'error-summary-body' }, [
          el('h2', {
            text: 'There is a problem with your feedback',
            attrs: { id: 'feedback-error-summary-title' },
          }),
          el('ul', { className: 'error-summary-list' }, items),
        ]),
      ],
    );
    messages.replaceChildren(summary);
    summary.focus();
  }

  function showSubmitError(message: string): void {
    const retryButton = el(
      'button',
      {
        className: 'button button-primary',
        attrs: { type: 'button', id: 'feedback-retry' },
      },
      [icon('RotateCcw'), 'Try again'],
    );
    const panel = el(
      'div',
      {
        className: 'error-summary submit-error',
        attrs: {
          id: 'feedback-submit-error',
          role: 'alert',
          tabindex: '-1',
          'aria-labelledby': 'feedback-submit-error-title',
        },
      },
      [
        el('span', { className: 'error-summary-icon', attrs: { 'aria-hidden': 'true' } }, [
          icon('CircleAlert'),
        ]),
        el('div', { className: 'error-summary-body' }, [
          el('h2', {
            text: 'We could not save your feedback',
            attrs: { id: 'feedback-submit-error-title' },
          }),
          el('p', { className: 'error-summary-text', text: message }),
          retryButton,
        ]),
      ],
    );
    retryButton.addEventListener('click', () => {
      void submitForm();
    });
    messages.replaceChildren(panel);
    panel.focus();
  }

  function receiptRow(label: string, value: Child): HTMLElement {
    return el('div', { className: 'preview-row' }, [
      el('dt', { text: label }),
      el('dd', { className: 'preview-value' }, [value]),
    ]);
  }

  function showSuccess(receipt: FeedbackReceipt): HTMLElement {
    const eventTitle = findEventTitle(events, receipt.eventId);
    const reviewLink = el(
      'a',
      {
        className: 'button button-primary',
        attrs: { href: buildReviewHash(receipt.eventId), id: 'feedback-success-review' },
      },
      [icon('ArrowRight'), 'Review feedback for this event'],
    );
    const anotherButton = el(
      'button',
      {
        className: 'button button-quiet',
        attrs: { type: 'button', id: 'feedback-another' },
      },
      [icon('MessageSquarePlus'), 'Write another response'],
    );
    anotherButton.addEventListener('click', () => {
      eventSelect.focus();
    });

    return el(
      'section',
      {
        className: 'success-panel',
        attrs: {
          id: 'feedback-success',
          role: 'status',
          tabindex: '-1',
          'aria-labelledby': 'feedback-success-title',
        },
      },
      [
        el('h2', {
          text: 'Thank you — your feedback was saved',
          attrs: { id: 'feedback-success-title' },
        }),
        el('p', {
          className: 'success-lead',
          text: `The feedback API stored your response as record #${receipt.id}.`,
        }),
        el('dl', { className: 'preview-list' }, [
          receiptRow('Event', eventTitle),
          receiptRow('Rating', `${receipt.rating} out of 5 — ${ratingLabel(receipt.rating)}`),
          receiptRow('Comment', receipt.comment),
          receiptRow(
            'Saved',
            el('time', {
              text: formatSubmittedAt(receipt.createdAt),
              attrs: { datetime: receipt.createdAt },
            }),
          ),
        ]),
        el('div', { className: 'button-row success-actions' }, [
          reviewLink,
          el(
            'a',
            {
              className: 'button button-quiet',
              attrs: { href: '#/review' },
            },
            [icon('ListChecks'), 'Review all feedback'],
          ),
          anotherButton,
        ]),
      ],
    );
  }

  async function submitForm(): Promise<void> {
    if (pending) {
      return;
    }
    clearMessages();
    clearFieldErrors();

    const result = validateFeedbackDraft(readDraft(), allowedEventIds);
    if (result.value === null) {
      showFieldErrors(result.errors);
      showFieldErrorSummary(result.errors);
      return;
    }

    const value = result.value;
    setPending(true);
    const pendingNotice = el('p', {
      className: 'pending-notice',
      text: 'Sending your feedback…',
      attrs: { id: 'feedback-pending', role: 'status', tabindex: '-1' },
    });
    messages.replaceChildren(pendingNotice);
    pendingNotice.focus();

    try {
      const receipt = await createFeedback({
        eventId: value.eventId,
        rating: value.rating,
        comment: value.comment,
      });
      if (!form.isConnected) {
        return;
      }
      setPending(false);
      form.reset();
      updateCounter();
      clearFieldErrors();
      const success = showSuccess(receipt);
      messages.replaceChildren(success);
      messages.append(
        renderSuccessToast({
          title: 'Feedback saved',
          message: `Thank you — your feedback was saved as record #${receipt.id}.`,
          onDismiss: () => {
            if (success.isConnected) {
              success.focus();
            }
          },
        }),
      );
      success.focus();
    } catch (error) {
      if (!form.isConnected) {
        return;
      }
      setPending(false);
      const fieldErrors = toClientFieldErrors(error);
      if (fieldErrors !== null) {
        clearMessages();
        showFieldErrors(fieldErrors);
        showFieldErrorSummary(fieldErrors);
        return;
      }
      showSubmitError(describeSubmitError(error));
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void submitForm();
  });

  // Clear stale messages as soon as the user edits the form (never while pending).
  form.addEventListener('input', () => {
    updateCounter();
    if (!pending) {
      clearMessages();
    }
  });
  form.addEventListener('change', () => {
    if (!pending) {
      clearMessages();
    }
  });

  form.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const link = target.closest<HTMLAnchorElement>('a[data-focus-target]');
    if (link === null) {
      return;
    }
    event.preventDefault();
    const targetId = link.dataset.focusTarget;
    if (targetId !== undefined) {
      focusElementById(targetId);
    }
  });

  resetButton.addEventListener('click', () => {
    if (pending) {
      return;
    }
    form.reset();
    updateCounter();
    clearMessages();
    clearFieldErrors();
    eventSelect.focus();
  });

  return form;
}

/**
 * Feedback page: loads events from the API, then mounts the form. While events
 * are loading or unavailable the page shows loading/error (with retry) states.
 */
export function renderFeedbackPage(initialEventId = ''): HTMLElement {
  const formContainer = el('div', {
    className: 'feedback-form-container',
    attrs: { id: 'feedback-form-container', 'aria-busy': 'false' },
  });

  const page = el('div', { className: 'page page-feedback' }, [
    el('section', { attrs: { 'aria-labelledby': 'feedback-title' } }, [
      el('div', { className: 'feedback-layout' }, [
        el('div', { className: 'feedback-intro' }, [
          el('p', { className: 'kicker', text: 'Feedback form' }),
          el('h1', {
            text: 'Share your feedback',
            attrs: { id: 'feedback-title', tabindex: '-1' },
          }),
          el('p', {
            className: 'lead',
            text: 'Tell us how the event went — pick an event, rate it from 1 to 5 and leave a comment.',
          }),
          el('div', { className: 'feedback-brief' }, [
            el('h2', { text: 'Before you start' }),
            el('ul', { className: 'brief-list' }, [
              renderBriefItem('CalendarDays', 'Event', 'Pick one from the stored sample list.'),
              renderBriefItem('Star', 'Rating', 'A score from 1 (poor) to 5 (excellent).'),
              renderBriefItem(
                'MessageSquareText',
                'Comment',
                '1 to 1,000 characters; spaces at either end are trimmed.',
              ),
            ]),
          ]),
          el('p', {
            className: 'note',
            text: 'Submitting saves your feedback to this local database. Please do not include names, contact details, or other personal information in your comment.',
          }),
        ]),
        formContainer,
      ]),
    ]),
  ]);

  async function loadForm(focusOnReady: boolean): Promise<void> {
    formContainer.setAttribute('aria-busy', 'true');
    formContainer.replaceChildren(renderLoadingPanel('Loading events…'));
    try {
      const events = await fetchEvents();
      if (!page.isConnected) {
        return;
      }
      formContainer.setAttribute('aria-busy', 'false');
      const form = buildFeedbackForm(events, initialEventId);
      formContainer.replaceChildren(form);
      if (focusOnReady) {
        form.querySelector<HTMLElement>('#feedback-event')?.focus();
      }
    } catch (error) {
      if (!page.isConnected) {
        return;
      }
      formContainer.setAttribute('aria-busy', 'false');
      const panel = renderErrorPanel({
        title: 'The feedback form could not be loaded',
        message: errorMessage(error, 'We could not load the event list. Please try again.'),
        retryLabel: 'Try again',
        onRetry: () => {
          void loadForm(true);
        },
      });
      formContainer.replaceChildren(panel);
      focusPanelHeading(panel);
    }
  }

  runAfterPageLoad(() => {
    void loadForm(false);
  });
  return page;
}
