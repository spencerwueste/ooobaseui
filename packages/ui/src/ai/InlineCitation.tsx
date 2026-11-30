import { Show, splitProps, type JSX } from 'solid-js'
import ExternalLink from 'lucide-solid/icons/external-link'
import { cx } from '../cx'

interface InlineCitationProps extends JSX.HTMLAttributes<HTMLSpanElement> {
  excerpt?: string
  index: number
  onOpenChange?: (open: boolean) => void
  onOpenSource?: () => void
  /** Controlled: the caller keeps the state and flips it in onOpenChange. */
  open?: boolean
  source: string
  title: string
}

function InlineCitation(props: InlineCitationProps) {
  const [l, rest] = splitProps(props, ['class', 'excerpt', 'index', 'onOpenChange', 'onOpenSource', 'open', 'source', 'title'])
  const open = () => l.open ?? false
  return (
    <span
      data-slot="inline-citation"
      {...rest}
      class={cx('relative inline-flex font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', l.class)}
    >
      <button
        aria-expanded={open()}
        class="inline-flex min-w-5 items-center justify-center rounded-md bg-muted px-1.5 py-0.5 align-super text-xs leading-4 font-[450] text-muted-foreground transition-colors outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => l.onOpenChange?.(!open())}
        type="button"
      >
        {l.index}
      </button>
      <Show when={open()}>
        <span class="absolute bottom-full left-1/2 z-20 mb-2 w-72 max-w-[calc(100vw-2rem)] origin-bottom -translate-x-1/2 rounded-[16px] bg-card p-4 text-muted-foreground shadow-card transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100">
          <span class="block card-heading leading-5 text-foreground">{l.title}</span>
          <span class="mt-1 block text-xs leading-5 text-muted-foreground">{l.source}</span>
          <Show when={l.excerpt}>
            <span class="mt-2 block text-xs leading-5 text-muted-foreground">{l.excerpt}</span>
          </Show>
          <button
            class="mt-3 inline-flex h-7 items-center justify-center gap-2 rounded-full border-0 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-primary-foreground outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => l.onOpenSource?.()}
            type="button"
          >
            Open source <ExternalLink class="size-3.5" stroke-width={1.75} />
          </button>
        </span>
      </Show>
    </span>
  )
}

export { InlineCitation }
export type { InlineCitationProps }
