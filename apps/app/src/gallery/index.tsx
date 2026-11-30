// The two halves every component gallery in this app is made of, whatever kit it shows:
//
//   ComponentIndex — the gallery's front page: the names only, in columns by group. Pointing at a name (or tabbing to
//                    it) floats a live preview of that component beside it; clicking opens the component's own page.
//   ComponentStage — a component's own page (<gallery>/<component-name>): the live demo alone in the middle, and a
//                    bar under it to switch between Preview and Code and to step to the previous or next component.
//
// Both take plain data, so the dashboard galleries (routes/AssistantComponents.tsx, routes/RequestComponents.tsx) and
// the docs gallery (docs/Gallery.tsx) share them. Links are plain anchors with full paths: the dashboard's router
// picks them up, the static docs just follow them.
import { createMemo, createSignal, For, onCleanup, Show, type JSX } from 'solid-js'
import { Dynamic, Portal } from 'solid-js/web'
import ChevronLeft from 'lucide-solid/icons/chevron-left'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import { buttonClass, cx } from '@base/ui'

export type GalleryItem = {
  /** The export name: RequestHeader. Shown as "Request Header", addressed as request-header. */
  name: string
  /** Other exports the demo shows, so the filter finds them too. */
  also?: string[]
  group: string
  about: string
  /** Where to import it from. */
  from?: string
  /** Needs room: a table, a pager. Gets a wider stage and a smaller preview. */
  wide?: boolean
  render: () => JSX.Element
  /** Where it appears for real: "Test in chat", "See it in Requests". */
  link?: { href: string; label: JSX.Element; title?: string }
  /** What the Code tab shows; see sourceFor. */
  code?: string
}

export * from './names'
import { titleOf } from './names'

// ── The index ──────────────────────────────────────────────────────────────────────────────────────────────────────

const PREVIEW = { w: 440, h: 290, gap: 20 }

export function ComponentIndex(props: { items: GalleryItem[]; groups: string[]; hrefFor: (item: GalleryItem) => string; class?: string }) {
  const [hover, setHover] = createSignal<{ item: GalleryItem; left: number; top: number }>()
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  // Beside the name: to its right when there is room, else to its left; kept inside the window top and bottom.
  const show = (item: GalleryItem, el: HTMLElement) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const r = el.getBoundingClientRect()
      const right = r.right + PREVIEW.gap
      const left = right + PREVIEW.w <= innerWidth - 12 ? right : Math.max(12, r.left - PREVIEW.gap - PREVIEW.w)
      const top = Math.min(Math.max(12, r.top + r.height / 2 - PREVIEW.h / 2), innerHeight - PREVIEW.h - 12)
      setHover({ item, left, top })
    }, 90)
  }
  const hide = () => { clearTimeout(timer); setHover(undefined) }
  const groups = createMemo(() => props.groups.map(name => ({ name, items: props.items.filter(i => i.group === name) })).filter(g => g.items.length))

  return (
    <div class={cx('columns-1 gap-x-10 sm:columns-2 xl:columns-3 2xl:columns-4', props.class)}>
      <For each={groups()}>{group => (
        <section class="mb-9 break-inside-avoid" aria-label={group.name}>
          <h2 class="m-0 mb-2 flex items-baseline gap-2 text-[0.8125rem] font-semibold">{group.name}<span class="font-normal text-faint">{group.items.length}</span></h2>
          <ul class="m-0 list-none p-0">
            <For each={group.items}>{item => (
              <li>
                <a href={props.hrefFor(item)} title={item.about}
                  class="inline-block py-1.5 text-[1.0625rem] leading-snug text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:text-foreground"
                  onMouseEnter={e => show(item, e.currentTarget)} onMouseLeave={hide}
                  onFocus={e => show(item, e.currentTarget)} onBlur={hide} onClick={hide}>
                  {titleOf(item.name)}
                </a>
              </li>
            )}</For>
          </ul>
        </section>
      )}</For>
      {/* The preview is a picture of the component, not a place to use it: it ignores the pointer, and is skipped on
          touch screens, where there is no hover to show it. */}
      <Show when={hover()} keyed>{h => (
        <Portal>
          <div aria-hidden="true"
            class="pointer-events-none fixed z-50 hidden place-items-center overflow-hidden rounded-2xl border border-border bg-card shadow-[0_12px_40px_rgb(0_0_0/0.14)] [@media(hover:hover)]:grid"
            style={{ left: `${h.left}px`, top: `${h.top}px`, width: `${PREVIEW.w}px`, height: `${PREVIEW.h}px` }}>
            <div class="shrink-0 p-6" style={{ width: h.item.wide ? '60rem' : '32rem', zoom: h.item.wide ? 0.42 : 0.72 }}>
              <Dynamic component={h.item.render} />
            </div>
          </div>
        </Portal>
      )}</Show>
    </div>
  )
}

// ── One component's page ───────────────────────────────────────────────────────────────────────────────────────────

type Step = { href: string; label: string }

export function ComponentStage(props: { item: GalleryItem; prev?: Step; next?: Step; class?: string }) {
  const [tab, setTab] = createSignal<'preview' | 'code'>('preview')
  const code = () => [props.item.from && `import { ${[props.item.name, ...(props.item.also ?? [])].join(', ')} } from '${props.item.from}'`, props.item.code].filter(Boolean).join('\n\n')
  const pill = 'grid h-9 place-items-center rounded-full border-0 px-4 text-[0.8125rem] font-medium no-underline cursor-pointer transition-colors'
  const idle = 'bg-muted text-foreground hover:bg-accent'
  return (
    <div class={cx('flex min-h-[32rem] flex-col', props.class)}>
      <header class="flex flex-wrap items-start justify-between gap-3 px-6 pt-6">
        <div class="min-w-0">
          <h1 class="m-0 font-serif text-[1.75rem] font-normal leading-tight">{titleOf(props.item.name)}</h1>
          <p class="m-0 mt-1 max-w-prose text-[0.875rem] text-muted-foreground"><span class="font-mono text-[0.75rem] text-primary">{props.item.name}</span> · {props.item.about}</p>
        </div>
        <Show when={props.item.link} fallback={<span class="shrink-0 pt-1 text-[0.6875rem] text-faint">Not in the app yet</span>}>{l => (
          <a href={l().href} title={l().title} class={buttonClass('outline', 'sm', 'shrink-0')}>{l().label}</a>
        )}</Show>
      </header>
      <div class="grid min-h-0 flex-1 place-items-center px-6 py-10">
        <Show when={tab() === 'preview'} fallback={
          <pre class="m-0 max-h-full w-full max-w-4xl overflow-auto rounded-xl bg-(--code-bg) p-5 font-mono text-[0.75rem] leading-relaxed text-(--code-fg)"><code>{code() || 'No source to show for this one.'}</code></pre>}>
          {/* Keyed on the component, so stepping to the next one starts its demo afresh. */}
          <Show when={props.item} keyed>{item => (
            <div class={cx('w-full min-w-0', item.wide ? 'max-w-5xl' : 'max-w-xl')}><Dynamic component={item.render} /></div>
          )}</Show>
        </Show>
      </div>
      <nav aria-label="Component" class="sticky bottom-0 flex items-center justify-center gap-1.5 pb-5 pt-2">
        <StepLink step={props.prev} dir="prev" class={cx(pill, idle, 'px-0 w-9')} />
        <button type="button" aria-pressed={tab() === 'preview'} class={cx(pill, tab() === 'preview' ? 'bg-foreground text-background' : idle)} onClick={() => setTab('preview')}>Preview</button>
        <button type="button" aria-pressed={tab() === 'code'} class={cx(pill, tab() === 'code' ? 'bg-foreground text-background' : idle)} onClick={() => setTab('code')}>Code</button>
        <StepLink step={props.next} dir="next" class={cx(pill, idle, 'px-0 w-9')} />
      </nav>
    </div>
  )
}

function StepLink(p: { step?: Step; dir: 'prev' | 'next'; class: string }) {
  const icon = () => <Dynamic component={p.dir === 'prev' ? ChevronLeft : ChevronRight} class="size-4" stroke-width={1.75} />
  const label = () => `${p.dir === 'prev' ? 'Previous' : 'Next'}: ${p.step?.label}`
  return (
    <Show when={p.step} fallback={<span class={cx(p.class, 'cursor-default opacity-40')} aria-hidden="true">{icon()}</span>}>
      <a href={p.step!.href} class={p.class} aria-label={label()} title={label()}>{icon()}</a>
    </Show>
  )
}
