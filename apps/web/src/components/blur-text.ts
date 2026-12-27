import { el, type Child } from '../lib/dom';

export interface BlurTextOptions {
  readonly text: string;
  readonly id?: string;
  readonly className?: string;
  readonly focusable?: boolean;
}

/**
 * React Bits-inspired "BlurText": splits a heading into word spans that blur
 * into place with a short stagger. The text colour stays opaque throughout,
 * so opened-state contrast is never lowered while the animation runs.
 */
export function renderBlurText(tag: 'h1' | 'h2', options: BlurTextOptions): HTMLElement {
  const words = options.text.split(/\s+/).filter((word) => word.length > 0);
  const children: Child[] = [];
  words.forEach((word, index) => {
    children.push(
      el('span', {
        className: 'blur-word',
        text: word,
        attrs: { style: `--word-index: ${index}` },
      }),
    );
    if (index < words.length - 1) {
      children.push(' ');
    }
  });
  const attrs: Record<string, string> = {};
  if (options.id !== undefined) {
    attrs.id = options.id;
  }
  if (options.focusable === true) {
    attrs.tabindex = '-1';
  }
  if (options.className !== undefined) {
    attrs.class = options.className;
  }
  return el(tag, { attrs }, children);
}
