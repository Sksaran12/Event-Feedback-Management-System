/**
 * Minimal safe DOM builder. All text is assigned through `textContent` and
 * attributes through `setAttribute`; never use innerHTML with user data.
 */
export type Child = Node | string | null | undefined | false;

export interface ElementOptions {
  className?: string;
  text?: string;
  attrs?: Readonly<Record<string, string>>;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  children: readonly Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.className !== undefined) {
    node.className = options.className;
  }
  if (options.text !== undefined) {
    node.textContent = options.text;
  }
  if (options.attrs !== undefined) {
    for (const [name, value] of Object.entries(options.attrs)) {
      node.setAttribute(name, value);
    }
  }
  for (const child of children) {
    if (child !== null && child !== undefined && child !== false) {
      node.append(child);
    }
  }
  return node;
}

/**
 * Starts background data loading for a freshly rendered page. On the first
 * document load this waits for the `load` event so the static loading state
 * paints first and API latency does not hold up page load; once loaded
 * (client-side navigation, retries) the task starts synchronously.
 */
export function runAfterPageLoad(task: () => void): void {
  if (document.readyState === 'complete') {
    task();
    return;
  }
  window.addEventListener(
    'load',
    () => {
      task();
    },
    { once: true },
  );
}

/** Focuses an element without throwing if it is missing from the DOM. */
export function focusElementById(id: string): boolean {
  const target = document.getElementById(id);
  if (target === null) {
    return false;
  }
  target.focus();
  return true;
}
