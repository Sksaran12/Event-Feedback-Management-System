/**
 * React Bits-inspired micro-interactions, implemented in vanilla TypeScript
 * for the Vite stack: pointer spotlight on cards, scroll reveal, and
 * word-by-word blur-in titles. Every effect is decorative and is disabled or
 * reduced under `prefers-reduced-motion`.
 */

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(reducedMotionQuery).matches;
}

function collectTargets(root: ParentNode, selector: string): HTMLElement[] {
  const found = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (root instanceof HTMLElement && root.matches(selector)) {
    found.unshift(root);
  }
  return found;
}

/**
 * SpotlightCard: tracks the pointer over cards marked with `data-spotlight`
 * and exposes the position as CSS custom properties (`--spotlight-x/y`).
 * Only attached for fine pointers and when reduced motion is not requested.
 */
export function initSpotlightCards(root: ParentNode = document): void {
  if (prefersReducedMotion() || typeof window.matchMedia !== 'function') {
    return;
  }
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }
  for (const card of collectTargets(root, '[data-spotlight]')) {
    if (card.dataset.spotlightBound === 'true') {
      continue;
    }
    card.dataset.spotlightBound = 'true';
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--spotlight-x', `${x.toFixed(1)}%`);
      card.style.setProperty('--spotlight-y', `${y.toFixed(1)}%`);
    });
  }
}

/**
 * Scroll reveal: elements marked with `data-reveal` slide into place once via
 * IntersectionObserver. Text stays fully opaque the whole time, so contrast
 * never drops during the transition.
 */
export function initReveal(root: ParentNode = document): void {
  const targets = collectTargets(root, '[data-reveal]');
  if (targets.length === 0) {
    return;
  }
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    for (const target of targets) {
      target.classList.add('is-revealed');
    }
    return;
  }
  document.documentElement.dataset.revealReady = 'true';
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  for (const target of targets) {
    if (target.dataset.revealBound === 'true') {
      continue;
    }
    target.dataset.revealBound = 'true';
    observer.observe(target);
  }
}

/** Initializes all motion effects for the current page view. */
export function initEffects(root: ParentNode = document): void {
  initSpotlightCards(root);
  initReveal(root);
}

/**
 * Binds effects for the initial shell and for page content rendered later
 * (async events, review cards, and form results).
 */
export function startEffectsObserver(): void {
  initEffects(document);
  if (typeof MutationObserver === 'undefined') {
    return;
  }
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLElement) {
          initEffects(node);
        }
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
