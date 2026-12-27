import {
  Activity,
  ArrowRight,
  CalendarDays,
  CalendarHeart,
  CalendarX,
  CheckCircle2,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Compass,
  createElement,
  Database,
  Filter,
  House,
  Inbox,
  ListChecks,
  Menu,
  MessageSquarePlus,
  MessageSquareText,
  Plus,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  type IconNode,
} from 'lucide';

/** Icons used by the interface, keyed by their Lucide component name. */
const ICONS = {
  Activity,
  ArrowRight,
  CalendarDays,
  CalendarHeart,
  CalendarX,
  CheckCircle2,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Compass,
  Database,
  Filter,
  House,
  Inbox,
  ListChecks,
  Menu,
  MessageSquarePlus,
  MessageSquareText,
  Plus,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/**
 * Builds a decorative Lucide SVG. Icons are always hidden from assistive
 * technology because adjacent text (or the control's label) carries meaning.
 */
export function icon(name: IconName, className = 'icon'): SVGSVGElement {
  return createElement(ICONS[name], {
    class: className,
    width: '1em',
    height: '1em',
    'aria-hidden': 'true',
    focusable: 'false',
  }) as unknown as SVGSVGElement;
}

/**
 * Replaces `<span data-lucide="IconName">` placeholders in static HTML with
 * their SVG icon. Dynamic page renderers call `icon()` directly.
 */
export function hydrateStaticIcons(root: ParentNode = document): void {
  for (const placeholder of root.querySelectorAll<HTMLElement>('[data-lucide]')) {
    const name = placeholder.dataset.lucide;
    if (name === undefined || !(name in ICONS)) {
      continue;
    }
    const svg = icon(name as IconName, placeholder.className || 'icon');
    for (const attr of ['id', 'data-lucide']) {
      const value = placeholder.getAttribute(attr);
      if (value !== null) {
        svg.setAttribute(attr === 'data-lucide' ? 'data-icon' : attr, value);
      }
    }
    placeholder.replaceWith(svg);
  }
}
