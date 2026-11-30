import { createMemo, createSignal, For, mergeProps, Show, splitProps, type JSX } from 'solid-js'
import { cx } from '../cx'

interface ContextSegment {
  id: string
  label: string
  tokens: number
}

interface ContextBreakdownProps extends JSX.HTMLAttributes<HTMLElement> {
  compacting?: boolean
  limit: number
  onCompact?: () => void
  segments: ContextSegment[]
  warnAt?: number
}

const segmentTones = ['bg-sky-500/80', 'bg-violet-500/80', 'bg-amber-500/80', 'bg-teal-500/80', 'bg-rose-500/80']

type Row = ContextSegment & { tone: string }

function ContextBreakdown(props: ContextBreakdownProps) {
  const merged = mergeProps({ compacting: false, warnAt: 0.8 }, props)
  const [local, rest] = splitProps(merged, ['class', 'compacting', 'limit', 'onCompact', 'segments', 'warnAt'])
  const [activeId, setActiveId] = createSignal<string>()
  const rows = createMemo<Row[]>(() =>
    local.segments.map((segment, index) => ({
      ...segment,
      tokens: Number.isFinite(segment.tokens) ? Math.max(0, segment.tokens) : 0,
      tone: segmentTones[index % segmentTones.length],
    })),
  )
  const used = () => rows().reduce((sum, row) => sum + row.tokens, 0)
  const capacity = () => (Number.isFinite(local.limit) ? Math.max(0, local.limit) : 0)
  const available = () => Math.max(capacity() - used(), 0)
  const total = () => Math.max(capacity(), used())
  const percentage = (tokens: number) => (total() > 0 ? (tokens / total()) * 100 : 0)
  const warning = () => capacity() > 0 && used() / capacity() >= local.warnAt
  const dim = (id: string) => activeId() !== undefined && activeId() !== id
  const shown = () => warning() || local.compacting
  // Keyed by id so a segment's bar keeps its element (and its width transition) when the numbers change.
  const row = (id: string) => createMemo<Row>(prev => rows().find(r => r.id === id) ?? prev, rows().find(r => r.id === id)!)

  return (
    <section
      aria-label="Context window"
      data-slot="context-breakdown"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <h3 class="text-sm leading-5 font-medium text-muted-foreground">Context window</h3>
      <p class="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
        <span class="text-[22px] leading-7 font-medium tracking-[-0.02em] text-foreground">
          {used().toLocaleString()} / {capacity().toLocaleString()}
        </span>
        <span class="text-sm text-muted-foreground">tokens · {Math.round(percentage(used()))}% used</span>
      </p>

      <div aria-hidden="true" class="mt-4 flex h-1.5 overflow-hidden rounded-full bg-foreground/8">
        <For each={rows().filter(r => r.tokens > 0).map(r => r.id)}>
          {id => {
            const r = row(id)
            return (
              <span
                class={cx(
                  'h-full shrink-0 border-r border-card transition-[width,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] last:border-r-0 motion-reduce:transition-none',
                  r().tone,
                  dim(id) && 'opacity-30',
                )}
                onPointerEnter={() => setActiveId(id)}
                onPointerLeave={() => setActiveId(undefined)}
                style={{ width: `${percentage(r().tokens)}%` }}
              />
            )
          }}
        </For>
      </div>

      <ul class="mt-5 space-y-1 tabular-nums">
        <For each={rows().map(r => r.id)}>
          {id => {
            const r = row(id)
            return (
              <li
                class={cx(
                  '-mx-2 flex items-center gap-2.5 rounded-md px-2 py-1 transition-[opacity,background-color] duration-150',
                  activeId() === id && 'bg-foreground/8',
                  dim(id) && 'opacity-50',
                )}
                onPointerEnter={() => setActiveId(id)}
                onPointerLeave={() => setActiveId(undefined)}
              >
                <span aria-hidden="true" class={cx('size-2 shrink-0 rounded-full', r().tone)} />
                <span class="min-w-0 flex-1 truncate text-foreground/80">{r().label}</span>
                <span class="text-foreground/80">{r().tokens.toLocaleString()}</span>
                <span class="w-10 text-right text-muted-foreground/70">{Math.round(percentage(r().tokens))}%</span>
              </li>
            )
          }}
        </For>
        <li class="mt-2 flex items-center gap-2.5 border-t border-foreground/8 pt-3">
          <span aria-hidden="true" class="size-2 shrink-0 rounded-full ring-1 ring-muted-foreground/60 ring-inset" />
          <span class="min-w-0 flex-1 truncate">Available</span>
          <span>{available().toLocaleString()}</span>
          <span class="w-10 text-right text-muted-foreground/70">{Math.round(percentage(available()))}%</span>
        </li>
      </ul>
      <div
        aria-live="polite"
        class={cx(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]',
          shown() ? 'mt-4 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div class="overflow-hidden">
          <div class="flex items-center gap-3 rounded-[12px] bg-foreground/8 px-3 py-2.5">
            <p class="min-w-0 flex-1 text-[13px] leading-5">
              {local.compacting ? 'Summarizing older turns…' : 'Approaching the limit. Older turns can be summarized to free space.'}
            </p>
            <Show when={local.onCompact}>
              <button
                class="h-7 shrink-0 rounded-full bg-card px-3 text-[13px] leading-5 text-foreground/80 transition-[opacity,scale] duration-150 outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/40 active:scale-[0.97] disabled:opacity-50"
                disabled={local.compacting}
                onClick={() => local.onCompact?.()}
                tabIndex={shown() ? 0 : -1}
                type="button"
              >
                {local.compacting ? 'Compacting' : 'Compact'}
              </button>
            </Show>
          </div>
        </div>
      </div>
    </section>
  )
}

export { ContextBreakdown }
export type { ContextSegment, ContextBreakdownProps }
