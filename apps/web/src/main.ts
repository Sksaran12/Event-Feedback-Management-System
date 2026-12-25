import './styles/main.css';
import { parseRoute, ROUTE_TITLES, type AppRoute, type RouteName } from './router';
import { renderEventsPage } from './pages/events-page';
import { renderFeedbackPage } from './pages/feedback-page';
import { renderHomePage } from './pages/home-page';
import { renderNotFoundPage } from './pages/not-found-page';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Required app shell element is missing: ${selector}`);
  }
  return element;
}

const view = requireElement<HTMLElement>('#view');
const main = requireElement<HTMLElement>('#main');
const announcer = requireElement<HTMLElement>('#route-announcer');
const skipLink = requireElement<HTMLAnchorElement>('.skip-link');
const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-route]'));

function renderPage(route: AppRoute): HTMLElement {
  switch (route.name) {
    case 'home':
      return renderHomePage();
    case 'events':
      return renderEventsPage();
    case 'feedback':
      return renderFeedbackPage(route.params.get('event') ?? '');
    case 'not-found':
      return renderNotFoundPage();
  }
}

function updateActiveNav(routeName: RouteName): void {
  for (const link of navLinks) {
    if (link.dataset.route === routeName) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

let isInitialRender = true;

function renderCurrentRoute(): void {
  const route = parseRoute(window.location.hash);
  document.title = ROUTE_TITLES[route.name];
  updateActiveNav(route.name);
  view.replaceChildren(renderPage(route));

  const heading = view.querySelector<HTMLElement>('h1');
  if (!isInitialRender) {
    (heading ?? main).focus();
    announcer.textContent = `${document.title} loaded.`;
  }
  isInitialRender = false;
}

// The skip link targets #main; prevent it from changing the hash route.
skipLink.addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

// In-page error-summary links also use hash-like hrefs for semantics; they are
// intercepted in the feedback page so the hash router is never triggered.

window.addEventListener('hashchange', renderCurrentRoute);
renderCurrentRoute();
