// Class fragments standing in for the source's shadcn Button, shared by the conversation components. cx() does not
// merge conflicting Tailwind classes, so these carry no size, radius, padding or text colour: each call site adds its own.
export const BTN =
  'inline-flex shrink-0 items-center justify-center border border-transparent whitespace-nowrap transition-all outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0'
export const BTN_GHOST = 'bg-transparent hover:bg-muted aria-expanded:bg-muted'
export const BTN_SECONDARY = 'bg-secondary text-foreground hover:bg-secondary/80'
/** The primary pill: the pigment with a lighter top edge. */
export const BTN_PRIMARY =
  'bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary text-primary-foreground hover:brightness-110'
/** Ghost icon buttons, as shadcn's size="icon-xs" and "icon-sm". */
export const BTN_ICON_XS = 'size-6 rounded-md [&_svg]:size-3'
export const BTN_ICON_SM = 'size-7 rounded-lg [&_svg]:size-4'
