import { findSampleEvent, formatEventDate, listSampleEvents } from '../data/sample-events';
import {
  MAX_COMMENT_LENGTH,
  RATING_LABELS,
  RATING_VALUES,
  validateFeedbackDraft,
  type FeedbackDraft,
  type FeedbackFieldErrors,
  type ValidatedFeedback,
} from '../features/feedback/validation';
import { el, focusElementById, type Child } from '../lib/dom';

type FieldKey = keyof FeedbackFieldErrors;

const FIELD_ORDER: readonly FieldKey[] = ['eventId', 'rating', 'comment'];

const FIELD_FOCUS_IDS: Readonly<Record<FieldKey, string>> = {
  eventId: 'feedback-event',
  rating: 'feedback-rating-1',
  comment: 'feedback-comment',
};

function fieldLabel(number: string, text: string): Child[] {
  return [
    el('span', { className: 'field-no', text: number, attrs: { 'aria-hidden': 'true' } }),
    document.createTextNode(text),
  ];
}

function renderBriefItem(term: string, detail: string): HTMLElement {
  return el('li', {}, [el('strong', { text: term }), el('span', { text: detail })]);
}

export function renderFeedbackPage(initialEventId = ''): HTMLElement {
  const events = listSampleEvents();
  const allowedEventIds = events.map((event) => event.id);

  // Messages region (error summary and valid-input preview live here).
  const messages = el('div', { className: 'form-messages', attrs: { id: 'feedback-messages' } });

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
  if (initialEventId !== '' && findSampleEvent(initialEventId) !== undefined) {
    eventSelect.value = initialEventId;
  }
  const eventError = el('p', {
    className: 'field-error',
    attrs: { id: 'feedback-event-error' },
  });
  eventError.hidden = true;

  // Rating radio group.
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
      el('legend', {}, fieldLabel('02', 'Rating')),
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
  const submitButton = el('button', {
    className: 'button button-primary',
    text: 'Check my feedback',
    attrs: { type: 'submit', id: 'feedback-submit' },
  });
  const resetButton = el('button', {
    className: 'button button-quiet',
    text: 'Clear form',
    attrs: { type: 'button', id: 'feedback-reset' },
  });

  const form = el(
    'form',
    {
      className: 'feedback-form',
      attrs: { id: 'feedback-form', 'aria-labelledby': 'feedback-title' },
    },
    [
      messages,
      el('p', { className: 'form-meta' }, [
        el('span', { text: 'Feedback form' }),
        el('span', { text: 'All fields are required' }),
      ]),
      el('div', { className: 'form-field' }, [
        el('label', { attrs: { for: 'feedback-event' } }, fieldLabel('01', 'Event')),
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
        el('label', { attrs: { for: 'feedback-comment' } }, fieldLabel('03', 'Comment')),
        el('p', { className: 'hint', attrs: { id: 'feedback-comment-hint' } }, [
          'Required. Enter 1 to 1,000 characters; leading and trailing spaces are removed. ',
          commentCount,
        ]),
        commentInput,
        commentError,
      ]),
      el('div', { className: 'form-actions' }, [submitButton, resetButton]),
    ],
  );
  form.noValidate = true;

  let errorSummary: HTMLElement | null = null;
  let previewRegion: HTMLElement | null = null;

  function clearPreview(): void {
    previewRegion?.remove();
    previewRegion = null;
  }

  function clearErrorSummary(): void {
    errorSummary?.remove();
    errorSummary = null;
  }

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
    clearPreview();
    clearErrorSummary();
    clearFieldErrors();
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

  function showErrorSummary(errors: FeedbackFieldErrors): void {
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
        el('h2', {
          text: 'There is a problem with your feedback',
          attrs: { id: 'feedback-error-summary-title' },
        }),
        el('ul', { className: 'error-summary-list' }, items),
      ],
    );
    errorSummary = summary;
    messages.append(summary);
    summary.focus();
  }

  function previewRow(label: string, value: string): HTMLElement {
    return el('div', { className: 'preview-row' }, [
      el('dt', { text: label }),
      el('dd', { className: 'preview-value', text: value }),
    ]);
  }

  function showPreview(value: ValidatedFeedback): void {
    const event = findSampleEvent(value.eventId);
    const eventTitle = event?.title ?? value.eventId;
    const preview = el(
      'section',
      {
        className: 'preview',
        attrs: {
          id: 'feedback-preview',
          role: 'status',
          tabindex: '-1',
          'aria-labelledby': 'feedback-preview-title',
        },
      },
      [
        el('h2', {
          text: 'Preview only — your feedback was not sent or saved',
          attrs: { id: 'feedback-preview-title' },
        }),
        el('p', {
          text: 'This Level 1 form checks entries in your browser. Sending feedback to the backend and saving it arrive at Levels 2–4.',
        }),
        el('dl', { className: 'preview-list' }, [
          previewRow('Event', eventTitle),
          previewRow('Rating', `${value.rating} out of 5 — ${RATING_LABELS[value.rating]}`),
          previewRow('Comment', value.comment),
        ]),
      ],
    );
    previewRegion = preview;
    messages.append(preview);
    preview.focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearMessages();

    const result = validateFeedbackDraft(readDraft(), allowedEventIds);
    if (result.value === null) {
      showFieldErrors(result.errors);
      showErrorSummary(result.errors);
      return;
    }
    showPreview(result.value);
  });

  // Clear stale messages and previews as soon as the user edits the form.
  form.addEventListener('input', () => {
    updateCounter();
    clearMessages();
  });
  form.addEventListener('change', () => {
    clearMessages();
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
    form.reset();
    updateCounter();
    clearMessages();
    eventSelect.focus();
  });

  return el('div', { className: 'page page-feedback' }, [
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
            text: 'Choose an event, rate it from 1 to 5, and tell us what stood out. The form checks your answers in the browser before showing a preview.',
          }),
          el('div', { className: 'feedback-brief' }, [
            el('h2', { text: 'Before you start' }),
            el('ul', { className: 'brief-list' }, [
              renderBriefItem('Event', 'Pick one from the sample list.'),
              renderBriefItem('Rating', 'A score from 1 (poor) to 5 (excellent).'),
              renderBriefItem(
                'Comment',
                '1 to 1,000 characters; spaces at either end are trimmed.',
              ),
            ]),
          ]),
          el('p', {
            className: 'note',
            text: 'Level 1 preview: this form runs entirely in your browser. Nothing is sent or saved yet — real submission arrives at Level 4.',
          }),
        ]),
        form,
      ]),
    ]),
  ]);
}
