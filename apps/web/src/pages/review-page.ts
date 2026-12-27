import {
  RATING_LABELS,
  type Event,
  type FeedbackItem,
  type Pagination,
  type Rating,
} from '@event-feedback/contracts';
import { icon } from '../components/icons';
import { focusPanelHeading, renderErrorPanel, renderLoadingPanel } from '../components/states';
import { el, runAfterPageLoad } from '../lib/dom';
import { formatSubmittedAt } from '../lib/format';
import { buildFeedbackHash } from '../router';
import { errorMessage, fetchEvents, fetchFeedback } from '../services/api';

export const REVIEW_PAGE_SIZE = 10;

function ratingLabel(rating: number): string {
  return RATING_LABELS[rating as Rating] ?? 'Rated';
}

function responseWord(total: number): string {
  return total === 1 ? 'response' : 'responses';
}

function renderFeedbackCard(item: FeedbackItem): HTMLElement {
  const headingId = `feedback-item-${item.id}-title`;
  return el('li', { className: 'feedback-entry' }, [
    el('article', { className: 'feedback-card', attrs: { 'aria-labelledby': headingId } }, [
      el('header', { className: 'feedback-card-head' }, [
        el('p', { className: 'kicker', text: `Response #${item.id}` }),
        el('h2', { text: item.eventTitle, attrs: { id: headingId, tabindex: '-1' } }),
      ]),
      el('p', { className: 'feedback-rating' }, [
        el('span', { className: 'visually-hidden', text: 'Rating: ' }),
        el('strong', { text: `${item.rating} / 5` }),
        el('span', { text: ` — ${ratingLabel(item.rating)}` }),
      ]),
      el('p', { className: 'feedback-comment', text: item.comment }),
      el('p', { className: 'feedback-meta' }, [
        icon('Clock'),
        el('span', { text: 'Submitted ' }),
        el('time', {
          text: formatSubmittedAt(item.createdAt),
          attrs: { datetime: item.createdAt },
        }),
      ]),
    ]),
  ]);
}

/**
 * Review page: newest-first feedback saved by attendees, with an event filter
 * and "Load more" pagination. Shows loading, error (with retry), empty, and
 * list states. Local development/demo only; the API fails closed in production.
 */
export function renderReviewPage(initialEventId = ''): HTMLElement {
  let events: Event[] = [];
  let selectedEventId = initialEventId;
  let items: FeedbackItem[] = [];
  let pagination: Pagination | null = null;
  let requestToken = 0;
  let loadingMore = false;

  const countStatus = el('p', {
    className: 'review-count',
    attrs: { id: 'review-count', role: 'status', 'aria-live': 'polite' },
  });

  const filterSelect = el('select', {
    className: 'select',
    attrs: { id: 'review-event', name: 'event' },
  });
  const filterForm = el(
    'form',
    {
      className: 'review-filters',
      attrs: { id: 'review-filters', 'aria-label': 'Filter feedback by event' },
    },
    [
      el('div', { className: 'form-field review-filter' }, [
        el('label', { text: 'Filter by event', attrs: { for: 'review-event' } }),
        filterSelect,
      ]),
    ],
  );
  filterForm.noValidate = true;
  filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  const content = el('div', {
    className: 'review-content',
    attrs: { id: 'review-content' },
  });

  const page = el('div', { className: 'page page-review' }, [
    el('section', { attrs: { 'aria-labelledby': 'review-title' } }, [
      el('header', { className: 'review-head' }, [
        el('div', {}, [
          el('p', { className: 'kicker', text: 'Review' }),
          el('h1', { text: 'Review feedback', attrs: { id: 'review-title', tabindex: '-1' } }),
        ]),
        el('p', {
          className: 'lead',
          text: 'Read feedback saved to the local database, newest first. This review view is for development and demo use only.',
        }),
      ]),
      el('p', {
        className: 'note review-note',
        text: 'Local demo mode — production review access control is awaiting an owner decision, so a production server will refuse this list.',
      }),
      el('div', { className: 'review-toolbar' }, [filterForm, countStatus]),
      content,
    ]),
  ]);

  function populateEventFilter(): void {
    const options: HTMLElement[] = [el('option', { text: 'All events', attrs: { value: '' } })];
    for (const event of events) {
      options.push(el('option', { text: event.title, attrs: { value: event.id } }));
    }
    if (selectedEventId !== '' && !events.some((event) => event.id === selectedEventId)) {
      options.push(
        el('option', {
          text: `Event ${selectedEventId}`,
          attrs: { value: selectedEventId },
        }),
      );
    }
    filterSelect.replaceChildren(...options);
    filterSelect.value = selectedEventId;
  }

  function countText(shown: number, total: number): string {
    return `Showing ${shown} of ${total} ${responseWord(total)}.`;
  }

  function queryFor(offset: number): { eventId?: string; limit: number; offset: number } {
    const base = { limit: REVIEW_PAGE_SIZE, offset };
    return selectedEventId === '' ? base : { eventId: selectedEventId, ...base };
  }

  function renderFooter(options: { error?: string } = {}): void {
    const footer = content.querySelector<HTMLElement>('#review-footer');
    if (footer === null || pagination === null) {
      return;
    }
    const children: HTMLElement[] = [
      el('p', {
        className: 'visually-hidden',
        attrs: { id: 'review-more-status', role: 'status', 'aria-live': 'polite' },
      }),
    ];
    if (options.error !== undefined) {
      children.push(
        el('p', {
          className: 'inline-error',
          text: options.error,
          attrs: { id: 'review-more-error', role: 'alert', tabindex: '-1' },
        }),
      );
    }
    if (pagination.hasMore) {
      const button = el(
        'button',
        {
          className: 'button button-quiet',
          attrs: { type: 'button', id: 'review-load-more' },
        },
        [
          icon('Plus'),
          options.error === undefined ? 'Load more feedback' : 'Try loading more again',
        ],
      );
      button.addEventListener('click', () => {
        void loadMore();
      });
      children.push(button);
    } else {
      children.push(
        el('p', {
          className: 'review-end',
          text: `You have reached the end — showing all ${pagination.total} ${responseWord(
            pagination.total,
          )}.`,
          attrs: { id: 'review-end', tabindex: '-1' },
        }),
      );
    }
    footer.replaceChildren(...children);
  }

  function renderLoadedState(focusHeading: boolean): void {
    if (pagination === null) {
      return;
    }
    if (items.length === 0) {
      const filtered = selectedEventId !== '';
      const emptyTitle = filtered ? 'No feedback for this event yet' : 'No feedback yet';
      countStatus.textContent = filtered ? 'No feedback for this event yet.' : 'No feedback yet.';
      const heading = el('h2', {
        text: emptyTitle,
        attrs: { id: 'review-empty-title', tabindex: '-1' },
      });
      const actions = el('div', { className: 'button-row' });
      if (filtered) {
        const clear = el(
          'button',
          {
            className: 'button button-quiet',
            attrs: { type: 'button', id: 'review-clear-filter' },
          },
          [icon('RotateCcw'), 'Show all feedback'],
        );
        clear.addEventListener('click', () => {
          selectedEventId = '';
          filterSelect.value = '';
          void loadFirstPage(false);
        });
        actions.append(clear);
      }
      actions.append(
        el(
          'a',
          {
            className: 'button button-primary',
            attrs: { href: filtered ? buildFeedbackHash(selectedEventId) : '#/feedback' },
          },
          [icon('MessageSquarePlus'), 'Share your feedback'],
        ),
      );
      const empty = el(
        'section',
        {
          className: 'empty-state review-empty',
          attrs: { 'aria-labelledby': 'review-empty-title' },
        },
        [
          el('span', { className: 'empty-icon', attrs: { 'aria-hidden': 'true' } }, [
            icon('Inbox'),
          ]),
          heading,
          el('p', {
            text: filtered
              ? 'No saved responses match this event filter yet. Choose another event or show all feedback.'
              : 'No responses have been saved yet. Submitted feedback will appear here, newest first.',
          }),
          actions,
        ],
      );
      content.replaceChildren(empty);
      if (focusHeading) {
        heading.focus();
      }
      return;
    }

    countStatus.textContent = countText(items.length, pagination.total);
    const list = el(
      'ol',
      { className: 'feedback-list', attrs: { id: 'feedback-list' } },
      items.map((item) => renderFeedbackCard(item)),
    );
    const footer = el('div', { className: 'review-footer', attrs: { id: 'review-footer' } });
    content.replaceChildren(list, footer);
    renderFooter();
    if (focusHeading) {
      content.querySelector<HTMLElement>('#feedback-list h2')?.focus();
    }
  }

  function renderLoadError(error: unknown, retry: () => void): void {
    countStatus.textContent = 'Feedback unavailable.';
    const panel = renderErrorPanel({
      title: 'Feedback could not be loaded',
      message: errorMessage(error, 'We could not load saved feedback. Please try again.'),
      retryLabel: 'Try again',
      onRetry: retry,
    });
    content.replaceChildren(panel);
    focusPanelHeading(panel);
  }

  async function loadInitial(focusAfterLoad = false): Promise<void> {
    const token = ++requestToken;
    loadingMore = false;
    items = [];
    pagination = null;
    content.setAttribute('aria-busy', 'true');
    content.replaceChildren(renderLoadingPanel('Loading feedback…'));
    countStatus.textContent = 'Loading feedback…';
    const [eventsResult, feedbackResult] = await Promise.allSettled([
      fetchEvents(),
      fetchFeedback(queryFor(0)),
    ]);
    if (!page.isConnected || token !== requestToken) {
      return;
    }
    if (eventsResult.status === 'fulfilled') {
      events = eventsResult.value;
    }
    // Keep the filter usable even if events failed to load (fallback option for a preselected id).
    populateEventFilter();
    if (feedbackResult.status === 'rejected') {
      content.setAttribute('aria-busy', 'false');
      renderLoadError(feedbackResult.reason, () => {
        void loadInitial(true);
      });
      return;
    }
    items = [...feedbackResult.value.items];
    pagination = feedbackResult.value.pagination;
    content.setAttribute('aria-busy', 'false');
    renderLoadedState(focusAfterLoad);
  }

  async function loadFirstPage(focusAfterLoad: boolean): Promise<void> {
    const token = ++requestToken;
    loadingMore = false;
    items = [];
    pagination = null;
    content.setAttribute('aria-busy', 'true');
    content.replaceChildren(renderLoadingPanel('Loading feedback…'));
    countStatus.textContent = 'Loading feedback…';
    try {
      const response = await fetchFeedback(queryFor(0));
      if (!page.isConnected || token !== requestToken) {
        return;
      }
      items = [...response.items];
      pagination = response.pagination;
      content.setAttribute('aria-busy', 'false');
      renderLoadedState(focusAfterLoad);
    } catch (error) {
      if (!page.isConnected || token !== requestToken) {
        return;
      }
      content.setAttribute('aria-busy', 'false');
      renderLoadError(error, () => {
        void loadFirstPage(true);
      });
    }
  }

  async function loadMore(): Promise<void> {
    if (loadingMore || pagination === null || !pagination.hasMore) {
      return;
    }
    loadingMore = true;
    const token = requestToken;
    const offset = items.length;
    const moreStatus = content.querySelector<HTMLElement>('#review-more-status');
    if (moreStatus !== null) {
      moreStatus.textContent = 'Loading more feedback…';
    }
    const button = content.querySelector<HTMLButtonElement>('#review-load-more');
    if (button !== null) {
      button.disabled = true;
      button.textContent = 'Loading more…';
    }
    try {
      const response = await fetchFeedback(queryFor(offset));
      if (!page.isConnected || token !== requestToken) {
        return;
      }
      loadingMore = false;
      const newItems = response.items;
      items = [...items, ...newItems];
      pagination = response.pagination;
      content
        .querySelector<HTMLElement>('#feedback-list')
        ?.append(...newItems.map(renderFeedbackCard));
      countStatus.textContent = countText(items.length, pagination.total);
      renderFooter();
      const firstNew = newItems[0];
      if (firstNew !== undefined) {
        content.querySelector<HTMLElement>(`#feedback-item-${firstNew.id}-title`)?.focus();
      } else {
        content.querySelector<HTMLElement>('#review-end')?.focus();
      }
    } catch (error) {
      if (!page.isConnected || token !== requestToken) {
        return;
      }
      loadingMore = false;
      renderFooter({
        error: errorMessage(error, 'We could not load more feedback. Please try again.'),
      });
      content.querySelector<HTMLElement>('#review-more-error')?.focus();
    }
  }

  filterSelect.addEventListener('change', () => {
    selectedEventId = filterSelect.value;
    void loadFirstPage(false);
  });

  populateEventFilter();
  runAfterPageLoad(() => {
    void loadInitial();
  });
  return page;
}
