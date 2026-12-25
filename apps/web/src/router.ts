/**
 * Hash-based client router.
 *
 * Hash routing needs no server rewrite or history fallback: the API serves the
 * built frontend at the same origin and every view lives at `#/...`.
 */
export type RouteName = 'home' | 'events' | 'feedback' | 'review' | 'not-found';

export interface AppRoute {
  readonly name: RouteName;
  readonly params: URLSearchParams;
}

export const SITE_NAME = 'Event Feedback Management System';

export const ROUTE_TITLES: Readonly<Record<RouteName, string>> = {
  home: SITE_NAME,
  events: `Events | ${SITE_NAME}`,
  feedback: `Feedback | ${SITE_NAME}`,
  review: `Review feedback | ${SITE_NAME}`,
  'not-found': `Page not found | ${SITE_NAME}`,
};

export function parseRoute(hash: string): AppRoute {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const queryIndex = raw.indexOf('?');
  const pathPart = queryIndex === -1 ? raw : raw.slice(0, queryIndex);
  const queryPart = queryIndex === -1 ? '' : raw.slice(queryIndex + 1);
  const normalized = pathPart.replace(/^\/+|\/+$/g, '');
  const params = new URLSearchParams(queryPart);

  switch (normalized) {
    case '':
    case 'home':
      return { name: 'home', params };
    case 'events':
      return { name: 'events', params };
    case 'feedback':
      return { name: 'feedback', params };
    case 'review':
      return { name: 'review', params };
    default:
      return { name: 'not-found', params };
  }
}

/** Builds the feedback route hash, optionally preselecting an event. */
export function buildFeedbackHash(eventId?: string): string {
  if (eventId === undefined || eventId === '') {
    return '#/feedback';
  }
  return `#/feedback?event=${encodeURIComponent(eventId)}`;
}

/** Builds the review route hash, optionally pre-filtering to one event. */
export function buildReviewHash(eventId?: string): string {
  if (eventId === undefined || eventId === '') {
    return '#/review';
  }
  return `#/review?event=${encodeURIComponent(eventId)}`;
}
