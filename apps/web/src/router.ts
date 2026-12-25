/**
 * Hash-based client router.
 *
 * Hash routing keeps Level 1 frontend-only: no server rewrite or history
 * fallback is required, so the backend stays unchanged until later levels.
 */
export type RouteName = 'home' | 'events' | 'feedback' | 'not-found';

export interface AppRoute {
  readonly name: RouteName;
  readonly params: URLSearchParams;
}

export const SITE_NAME = 'Event Feedback Management System';

export const ROUTE_TITLES: Readonly<Record<RouteName, string>> = {
  home: SITE_NAME,
  events: `Events | ${SITE_NAME}`,
  feedback: `Feedback | ${SITE_NAME}`,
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
