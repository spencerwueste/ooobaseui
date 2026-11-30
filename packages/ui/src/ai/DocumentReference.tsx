import { Show, splitProps, type JSX } from 'solid-js'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import FileText from 'lucide-solid/icons/file-text'
import { cx } from '../cx'

interface DocumentReferenceProps extends JSX.HTMLAttributes<HTMLElement> {
  excerpt?: string
  label?: string
  location?: string
  metadata?: string
  onOpen?: () => void
  title: string
}

function DocumentReference(props: DocumentReferenceProps) {
  const [l, rest] = splitProps(props, ['class', 'excerpt', 'label', 'location', 'metadata', 'onOpen', 'title'])
  return (
    <article
      data-slot="document-reference"
      {...rest}
      class={cx('rounded-[16px] bg-card p-4 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <div class="flex items-start gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
          <FileText class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <p class="m-0 text-xs leading-5 text-muted-foreground">{l.label ?? 'Source'}</p>
          <h3 class="m-0 mt-0.5 truncate card-heading text-foreground">{l.title}</h3>
          <Show when={l.location || l.metadata}>
            <p class="m-0 mt-1 text-xs leading-5 text-muted-foreground">{[l.location, l.metadata].filter(Boolean).join(' · ')}</p>
          </Show>
        </div>
        <Show when={l.onOpen}>
          <button
            aria-label={`Open ${l.title}`}
            class="group/button inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => l.onOpen?.()}
            type="button"
          >
            <ArrowUpRight
              stroke-width={1.75}
              class="size-4 transition-[translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/button:translate-x-px group-hover/button:-translate-y-px motion-reduce:transition-none"
            />
          </button>
        </Show>
      </div>
      <Show when={l.excerpt}>
        <blockquote class="m-0 mt-3 rounded-[10px] border-0 bg-muted/45 px-3 py-2.5 text-xs leading-5 text-muted-foreground">{l.excerpt}</blockquote>
      </Show>
    </article>
  )
}

export { DocumentReference }
export type { DocumentReferenceProps }
