import '@fontsource-variable/inter';
import './styles/main.css';
import { startEffectsObserver } from './components/effects';
import { hydrateStaticIcons, icon } from './components/icons';
import { parseRoute, ROUTE_TITLES, type AppRoute, type RouteName } from './router';
import { renderEventsPage } from './pages/events-page';
import { renderFeedbackPage } from './pages/feedback-page';
import { renderHomePage } from './pages/home-page';
import { renderNotFoundPage } from './pages/not-found-page';
import { renderReviewPage } from './pages/review-page';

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
const navToggle = requireElement<HTMLButtonElement>('#nav-toggle');
const primaryNav = requireElement<HTMLElement>('#primary-nav');
const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-route]'));
const desktopNavQuery = window.matchMedia('(min-width: 641px)');

function renderPage(route: AppRoute): HTMLElement {
  switch (route.name) {
    case 'home':
      return renderHomePage();
    case 'events':
      return renderEventsPage();
    case 'feedback':
      return renderFeedbackPage(route.params.get('event') ?? '');
    case 'review':
      return renderReviewPage(route.params.get('event') ?? '');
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

hydrateStaticIcons(document);
startEffectsObserver();

/** Mobile navigation disclosure; desktop nav stays visible via CSS. */
function setNavOpen(open: boolean): void {
  primaryNav.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  navToggle.replaceChildren(icon(open ? 'X' : 'Menu', 'icon'));
}

function isNavOpen(): boolean {
  return navToggle.getAttribute('aria-expanded') === 'true';
}

setNavOpen(false);

navToggle.addEventListener('click', (event) => {
  event.stopPropagation();
  setNavOpen(!isNavOpen());
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isNavOpen()) {
    setNavOpen(false);
    navToggle.focus();
  }
});

document.addEventListener('click', (event) => {
  const target = event.target;
  if (
    isNavOpen() &&
    target instanceof Node &&
    !primaryNav.contains(target) &&
    !navToggle.contains(target)
  ) {
    setNavOpen(false);
  }
});

desktopNavQuery.addEventListener('change', (event) => {
  if (event.matches) {
    setNavOpen(false);
  }
});

let isInitialRender = true;

function renderCurrentRoute(): void {
  if (isNavOpen()) {
    setNavOpen(false);
  }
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

window.addEventListener('hashchange', renderCurrentRoute);
renderCurrentRoute();
