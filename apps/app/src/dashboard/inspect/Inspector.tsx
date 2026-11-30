// Inspect mode: switch it on (the pill at the bottom of the page, or Alt+I), point at anything on the page and it is
// outlined; click and a drawer slides over the right edge with what that thing is: its name, what it does, where to
// import it, a live preview and its code, and a link to its own page in the gallery.
//
// It reads data-component="Name Other" off the page's own elements (the same tags "See it in …" uses), so any element
// that carries one can be picked. While inspecting, a click on a tagged element picks it instead of doing what it
// normally does; everything else, the sidebar included, works as usual. Escape leaves inspect mode.
import { createEffect, createMemo, createResource, createSignal, For, on as onChange, onCleanup, onMount, Show, untrack } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { useLocation } from '@solidjs/router'
import ScanSearch from 'lucide-solid/icons/scan-search'
import X from 'lucide-solid/icons/x'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import Layers from 'lucide-solid/icons/layers'
import { PanelSlide, PANEL_W, cx } from '@base/ui'
import { titleOf } from '../../gallery/names'
import { variantParts, type VariantPart } from './variants'
import { GoTo, PILL, POPOVER, PillStack, setDocked } from '../preview/GoTo'
import { ThemePicker } from '../theme/ThemePicker'
import { AskToggle } from '../ask/AskLayer'
import { askMode } from '../ask/store'

const TAG = '[data-component]'
const names = (el: Element) => (el as HTMLElement).dataset.component!.split(' ').filter(Boolean)
const inInspector = (t: EventTarget | null) => t instanceof Element && !!t.closest('[data-inspector]')
const tagged = (t: EventTarget | null) => (t instanceof Element && !inInspector(t) ? (t.closest(TAG) as HTMLElement | null) : null)

export function Inspector() {
  const loc = useLocation()
  const path = () => loc.pathname.replace(/^\/app/, '') || '/'
  const [on, setOn] = createSignal(false)
  const [menu, setMenu] = createSignal(false)
  const [el, setEl] = createSignal<HTMLElement>()
  const [name, setName] = createSignal('')
  let hover: HTMLElement | undefined

  const mark = (e: HTMLElement | undefined, cls: string, v: boolean) => e?.classList.toggle(cls, v)
  const unhover = () => { mark(hover, 'inspect-hover', false); hover = undefined }
  const pick = (e: HTMLElement | undefined, n?: string) => {
    mark(el(), 'inspect-picked', false)
    setEl(e)
    setName(e ? n ?? names(e)[0] : '')
    mark(e, 'inspect-picked', true)
  }
  const stop = () => { unhover(); pick(undefined); setOn(false) }

  // The parts the page is made of, outermost last: what the picked thing sits inside.
  const inside = createMemo(() => {
    const out: HTMLElement[] = []
    for (let p = el()?.parentElement?.closest(TAG) as HTMLElement | null | undefined; p; p = p.parentElement?.closest(TAG) as HTMLElement | null) out.push(p)
    return out
  })

  // The shell's row of pills carries Go to as well, so the floating one (App.tsx) stands down while this is mounted.
  onMount(() => { setDocked(true); onCleanup(() => setDocked(false)) })

  onMount(() => {
    const over = (e: PointerEvent) => {
      if (!on()) return
      const t = tagged(e.target)
      if (t === hover) return
      unhover()
      if (t && t !== el()) { hover = t; mark(t, 'inspect-hover', true) }
    }
    // Capture phase, so the page's own handlers (links, menus that open on pointer down) never see the click.
    const swallow = (e: Event) => { if (on() && tagged(e.target)) { e.preventDefault(); e.stopPropagation() } }
    const click = (e: MouseEvent) => {
      const t = on() ? tagged(e.target) : null
      if (!t) return
      e.preventDefault(); e.stopPropagation()
      unhover(); pick(t)
    }
    const key = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'KeyI') { e.preventDefault(); on() ? stop() : setOn(true) }
      else if (e.key === 'Escape' && menu()) setMenu(false)
      else if (e.key === 'Escape' && on()) { el() ? pick(undefined) : stop() }
    }
    document.addEventListener('pointerover', over, true)
    document.addEventListener('pointerdown', swallow, true)
    document.addEventListener('mousedown', swallow, true)
    document.addEventListener('click', click, true)
    // A click anywhere outside the Variants menu closes it.
    const away = (e: PointerEvent) => { if (menu() && !(e.target instanceof Element && e.target.closest('[data-variants]'))) setMenu(false) }
    document.addEventListener('pointerdown', away)
    onCleanup(() => document.removeEventListener('pointerdown', away))
    window.addEventListener('keydown', key)
    onCleanup(() => {
      document.removeEventListener('pointerover', over, true)
      document.removeEventListener('pointerdown', swallow, true)
      document.removeEventListener('mousedown', swallow, true)
      document.removeEventListener('click', click, true)
      window.removeEventListener('keydown', key)
      document.body.classList.remove('inspecting')
    })
  })
  createEffect(() => document.body.classList.toggle('inspecting', on()))
  // A new page has new elements: forget the old pick.
  createEffect(onChange(path, () => untrack(() => pick(undefined)), { defer: true }))

  // The registry is only fetched once something is picked.
  const [registry] = createResource(() => !!el() || undefined, () => import('./registry'))
  const found = createMemo(() => (name() ? registry()?.lookup(name(), path()) : undefined))
  const open = () => !!el()

  return (
    <div data-inspector>
      <div class="absolute bottom-4 z-40 transition-[right] duration-200" style={{ right: open() ? `${PANEL_W + 16}px` : '1rem' }}>
        <PillStack active={on() || askMode()}>
        <Show when={variantParts().length}>
          <div data-variants>
            <button type="button" aria-expanded={menu()} aria-haspopup="dialog" title="Switch each part of this page to another level"
              onClick={() => setMenu(!menu())}
              class={cx(PILL, menu() ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
              <Layers class="size-4" stroke-width={1.75} />Variants
            </button>
            <Show when={menu()}>
              <div role="dialog" aria-label="Variants" class={cx(POPOVER, 'w-80 rounded-xl border border-border bg-card p-1.5 shadow-[0_8px_32px_rgb(0_0_0/0.14)]')}>
                <For each={variantParts()}>{part => <VariantRow part={part} />}</For>
              </div>
            </Show>
          </div>
        </Show>
        <GoTo />
        <ThemePicker />
        <AskToggle />
        <button type="button" aria-pressed={on()} title={`Inspect components (${/Mac/.test(navigator.userAgent) ? '⌥' : 'Alt+'}I)`}
          onClick={() => (on() ? stop() : setOn(true))}
          class={cx(PILL, on() ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
          <ScanSearch class="size-4" stroke-width={1.75} />{on() ? 'Inspecting' : 'Inspect'}
        </button>
        </PillStack>
      </div>

      <PanelSlide open={open()} label="Component details">
        <div class="flex h-full min-h-0 flex-col border-l border-border bg-card shadow-[-12px_0_32px_rgb(0_0_0/0.10)]">
          <header class="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div class="min-w-0">
              <p class="m-0 text-[0.6875rem] uppercase tracking-[0.06em] text-faint">{found()?.group ?? 'Component'}</p>
              <h2 class="m-0 mt-0.5 truncate font-serif text-[1.25rem] font-normal leading-tight">{titleOf(name())}</h2>
              <p class="m-0 font-mono text-[0.6875rem] text-primary">{name()}</p>
            </div>
            <button type="button" aria-label="Close" onClick={() => pick(undefined)}
              class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted-foreground outline-none hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <X class="size-4" stroke-width={1.75} />
            </button>
          </header>

          <div class="min-h-0 flex-1 flex flex-col gap-5 overflow-y-auto px-5 py-4">
            {/* What this element is made of, when the page tagged more than one name on it. */}
            <Show when={el() && names(el()!).length > 1}>
              <Group label="This element">
                <div class="flex flex-wrap gap-1.5">
                  <For each={names(el()!)}>{n => (
                    <button type="button" aria-pressed={n === name()} onClick={() => setName(n)}
                      class={cx('cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[0.6875rem] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        n === name() ? 'border-foreground bg-foreground text-background' : 'border-border bg-transparent text-muted-foreground hover:bg-accent')}>{n}</button>
                  )}</For>
                </div>
              </Group>
            </Show>

            <Show when={found()} fallback={
              <p class="m-0 text-[0.8125rem] text-muted-foreground">{registry.loading ? 'Looking it up…' : 'This one isn’t listed in a gallery yet, so there is nothing more to show.'}</p>}>{f => (
              <>
                <p class="m-0 text-[0.875rem] leading-relaxed text-muted-foreground">{f().about}</p>

                <Group label="Preview">
                  <div class="grid place-items-center overflow-hidden rounded-xl border border-border bg-background p-3">
                    {/* Shown at a fraction of its size, so a wide table still fits the drawer. */}
                    <div class="pointer-events-none shrink-0" aria-hidden="true" style={{ width: f().wide ? '60rem' : '32rem', zoom: f().wide ? 0.3 : 0.56 }}>
                      <Dynamic component={f().render} />
                    </div>
                  </div>
                </Group>

                <Show when={f().from}>
                  <Group label="Import">
                    <pre class="m-0 overflow-x-auto rounded-lg bg-(--code-bg) p-3 font-mono text-[0.6875rem] leading-relaxed text-(--code-fg)"><code>{`import { ${[f().name, ...(f().also ?? [])].join(', ')} } from '${f().from}'`}</code></pre>
                  </Group>
                </Show>

                <Show when={f().code}>
                  <details class="group">
                    <summary class="flex cursor-pointer list-none items-center gap-1 text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-faint [&::-webkit-details-marker]:hidden">
                      <ChevronRight class="size-3 transition-transform group-open:rotate-90" />Demo source
                    </summary>
                    <pre class="m-0 mt-2 max-h-72 overflow-auto rounded-lg bg-(--code-bg) p-3 font-mono text-[0.6875rem] leading-relaxed text-(--code-fg)"><code>{f().code}</code></pre>
                  </details>
                </Show>

                <a href={f().href} class="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-primary no-underline hover:underline">
                  <ArrowUpRight class="size-3.5" stroke-width={1.75} />Open in the {f().gallery}
                </a>
              </>
            )}</Show>

            <Show when={inside().length}>
              <Group label="Inside">
                <ul class="m-0 flex list-none flex-col gap-1 p-0">
                  <For each={inside()}>{p => (
                    <li><button type="button" onClick={() => pick(p)}
                      class="cursor-pointer border-0 bg-transparent p-0 text-left font-mono text-[0.75rem] text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground">
                      {names(p)[0]}<Show when={names(p).length > 1}><span class="text-faint"> · {names(p).slice(1).join(' · ')}</span></Show>
                    </button></li>
                  )}</For>
                </ul>
              </Group>
            </Show>
          </div>
        </div>
      </PanelSlide>
    </div>
  )
}

/** One part in the Variants menu: its name and current level, the 1–5 switch, and what the current level adds. */
const VariantRow = (p: { part: VariantPart }) => {
  const [peek, setPeek] = createSignal<number>()
  const shown = () => p.part.levels[peek() ?? p.part.value()]
  return (
    <section class="rounded-lg px-2.5 py-2 hover:bg-muted/50">
      <div class="flex items-center justify-between gap-3">
        <h3 class="m-0 text-[0.8125rem] font-medium">{p.part.label}</h3>
        <div class="flex gap-0.5 rounded-md bg-muted p-0.5" role="radiogroup" aria-label={`${p.part.label} level`} onPointerLeave={() => setPeek()}>
          <For each={p.part.levels}>{(l, i) => (
            <button type="button" role="radio" aria-checked={i() === p.part.value()} title={l.name}
              onClick={() => p.part.set(i())} onPointerEnter={() => setPeek(i())}
              class={cx('grid h-6 w-6 cursor-pointer place-items-center rounded border-0 text-[0.75rem] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                i() === p.part.value() ? 'bg-card font-medium text-foreground shadow-sm' : 'bg-transparent text-muted-foreground hover:text-foreground')}>{i() + 1}</button>
          )}</For>
        </div>
      </div>
      <p class="m-0 mt-1 text-[0.75rem] leading-snug text-muted-foreground">
        <span class="text-foreground">{shown().name}</span> — {shown().adds}
      </p>
    </section>
  )
}

const Group = (p: { label: string; children: import('solid-js').JSX.Element }) => (
  <section>
    <h3 class="m-0 mb-2 text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-faint">{p.label}</h3>
    {p.children}
  </section>
)
