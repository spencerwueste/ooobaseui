// "Go to": the pill at the bottom right of every page (beside Inspect inside the dashboard, on its own everywhere
// else), or Alt+G. It lists every screen the app has and takes you straight to it.
//
// The screens around signing in open as previews (/app/preview/<id>, routes/Preview.tsx): sample details, no session,
// nothing sent to the auth service, so the verification code or the invitation steps can be looked at without being
// part-way through a real sign-in. The dashboard's own pages are ordinary links: they go through the gate, so signed
// out they land on sign-in first.
import { createMemo, createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { A, useLocation, useNavigate } from '@solidjs/router'
import Compass from 'lucide-solid/icons/compass'
import Lock from 'lucide-solid/icons/lock'
import Wrench from 'lucide-solid/icons/wrench'
import { cx } from '@base/ui'
import { PAGES, SCREENS } from './screens'
import { ThemePicker } from '../theme/ThemePicker'

export const PILL = 'flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[0.8125rem] font-medium shadow-[0_4px_16px_rgb(0_0_0/0.12)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring'
/** Where a pill's panel opens: to the left of the stacked pills, level with their bottom, so it covers none of them. */
export const POPOVER = 'absolute bottom-0 right-full mr-2'

/**
 * The bottom-right tools, collapsed into one pill: hovering it (or focusing, or tapping it) stacks the others above it.
 * The stack stays out while one of them has its panel open; `active` darkens the pill while a mode (Inspect, Ask) is on.
 * The pill itself is hidden until the pointer comes into the bottom-right corner of the window (or it is focused,
 * a panel is open, or a mode is on), and slips away again a moment after the pointer leaves.
 */
const CORNER = { w: 240, h: 160 }
export function PillStack(p: { children: JSX.Element; active?: boolean }) {
  const [open, setOpen] = createSignal(false)
  const [near, setNear] = createSignal(false)
  let root!: HTMLDivElement
  let hide: number | undefined
  onMount(() => {
    const away = (e: PointerEvent) => { if (open() && !(e.target instanceof Node && root.contains(e.target))) setOpen(false) }
    const move = (e: PointerEvent) => {
      const inCorner = e.clientX > innerWidth - CORNER.w && e.clientY > innerHeight - CORNER.h
      if (inCorner || (e.target instanceof Node && root.contains(e.target))) { clearTimeout(hide); hide = undefined; setNear(true) }
      else if (near() && hide === undefined) hide = window.setTimeout(() => { hide = undefined; setNear(false); setOpen(false) }, 400)
    }
    const leave = () => { clearTimeout(hide); hide = undefined; setNear(false); setOpen(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    onCleanup(() => {
      clearTimeout(hide)
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    })
  })
  const shown = 'group-hover/stack:pointer-events-auto group-hover/stack:translate-y-0 group-hover/stack:opacity-100 group-focus-within/stack:pointer-events-auto group-focus-within/stack:translate-y-0 group-focus-within/stack:opacity-100 group-has-[[aria-expanded=true]]/stack:pointer-events-auto group-has-[[aria-expanded=true]]/stack:translate-y-0 group-has-[[aria-expanded=true]]/stack:opacity-100'
  return (
    <div ref={root} class={cx('group/stack relative flex flex-col items-end transition duration-200',
      near() || open() || p.active ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100 has-[[aria-expanded=true]]:pointer-events-auto has-[[aria-expanded=true]]:translate-y-0 has-[[aria-expanded=true]]:opacity-100')}>
      {/* pb-2 rather than a margin, so the pointer crosses from the pill to the stack without leaving it. */}
      <div class={cx('absolute bottom-full right-0 flex flex-col items-end gap-2 pb-2 transition duration-150',
        open() ? 'pointer-events-auto translate-y-0 opacity-100' : cx('pointer-events-none translate-y-1 opacity-0', shown))}>
        {p.children}
      </div>
      <button type="button" aria-label="Tools" aria-haspopup="true" onClick={() => setOpen(!open())}
        class={cx(PILL, p.active ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
        <Wrench class="size-4 shrink-0" stroke-width={1.75} />Tools
      </button>
    </div>
  )
}

/** Whether the dashboard shell is on screen: it carries the pill in its own row beside Inspect, so the floating one stands down. */
export const [docked, setDocked] = createSignal(false)

/** Preview only: whether the sample visitor is signed in (to somebody with an organization). Screens that branch on it read this. */
const SIGNED_IN_KEY = 'base.preview.signedIn'
const [signedIn, setSignedIn] = createSignal(typeof sessionStorage === 'undefined' || sessionStorage.getItem(SIGNED_IN_KEY) !== 'false')
export const previewSignedIn = signedIn
/** Kept for the tab's session, so a reload or a pasted preview link keeps the visitor the switch was set to. */
export const setPreviewSignedIn = (on: boolean) => {
  setSignedIn(on)
  try { sessionStorage.setItem(SIGNED_IN_KEY, String(on)) } catch { /* private mode: in-memory only */ }
}

type Entry = { href: string; label: string; group: string; live?: boolean }
const ENTRIES: Entry[] = [
  ...PAGES.map(p => ({ ...p, group: 'Dashboard', live: true })),
  ...SCREENS.map(s => ({ href: `/preview/${s.id}`, label: s.label, group: s.group })),
]

export function GoTo() {
  const loc = useLocation()
  const nav = useNavigate()
  const path = () => loc.pathname.replace(/^\/app/, '').replace(/\/$/, '') || '/'
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  const here = (e: Entry) => (e.href === '/' ? path() === '/' : path() === e.href || (!!e.live && path().startsWith(e.href + '/')))
  const previewing = () => SCREENS.find(s => path() === `/preview/${s.id}`)
  const shown = createMemo(() => {
    const q = query().trim().toLowerCase()
    return q ? ENTRIES.filter(e => `${e.group} ${e.label}`.toLowerCase().includes(q)) : ENTRIES
  })
  const groups = createMemo(() => [...new Set(shown().map(e => e.group))].map(g => ({ name: g, items: shown().filter(e => e.group === g) })))
  const close = () => { setOpen(false); setQuery('') }

  onMount(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'KeyG') { e.preventDefault(); open() ? close() : setOpen(true) }
      else if (e.key === 'Escape' && open()) close()
    }
    const away = (e: PointerEvent) => { if (open() && !(e.target instanceof Element && e.target.closest('[data-goto]'))) close() }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away)
    onCleanup(() => { window.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away) })
  })

  return (
    <div data-goto>
      <button type="button" aria-expanded={open()} aria-haspopup="dialog" title={`Go to any screen (${/Mac/.test(navigator.userAgent) ? '⌥' : 'Alt+'}G)`}
        onClick={() => (open() ? close() : setOpen(true))}
        class={cx(PILL, open() ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
        <Compass class="size-4 shrink-0" stroke-width={1.75} />
        <span class="max-w-[14rem] truncate">{previewing() ? `Preview: ${previewing()!.label}` : 'Go to'}</span>
      </button>
      <Show when={open()}>
        <div role="dialog" aria-label="Go to a screen" class={cx(POPOVER, 'flex max-h-[min(32rem,calc(100svh-5rem))] w-80 flex-col overflow-hidden rounded-xl border border-border bg-card text-left text-foreground shadow-[0_8px_32px_rgb(0_0_0/0.14)]')}>
          <input aria-label="Find a screen" placeholder="Find a screen…" ref={el => queueMicrotask(() => el.focus())}
            class="h-10 w-full shrink-0 border-0 border-b border-border bg-transparent px-3.5 text-[0.8125rem] text-foreground outline-none placeholder:text-faint"
            value={query()} onInput={e => setQuery(e.currentTarget.value)}
            onKeyDown={e => { if (e.key === 'Enter' && shown()[0]) { nav(shown()[0].href); close() } }} />
          <div class="min-h-0 flex-1 overflow-y-auto p-1.5">
            <For each={groups()} fallback={<p class="m-0 px-2.5 py-3 text-[0.8125rem] text-muted-foreground">No screen matches “{query()}”.</p>}>{g => (
              <section class="mb-1.5 last:mb-0">
                <h3 class="m-0 flex items-center gap-1.5 px-2.5 pb-1 pt-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-faint">
                  {g.name}
                  <Show when={g.items[0].live} fallback={<span class="normal-case tracking-normal">· preview, no sign-in</span>}>
                    <span class="inline-flex items-center gap-1 normal-case tracking-normal">· <Lock class="size-3" stroke-width={1.75} />needs sign-in</span>
                  </Show>
                </h3>
                <For each={g.items}>{e => (
                  <A href={e.href} onClick={close} aria-current={here(e) ? 'page' : undefined}
                    class={cx('block truncate rounded-lg px-2.5 py-1.5 text-[0.8125rem] no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      here(e) ? 'bg-foreground/[0.07] font-medium text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground')}>{e.label}</A>
                )}</For>
              </section>
            )}</For>
          </div>
        </div>
      </Show>
    </div>
  )
}

/** Preview screens only: a two-way switch for the sample visitor, beside the pill. */
function SignedInToggle() {
  const opt = (on: boolean, label: string) => (
    <button type="button" aria-pressed={previewSignedIn() === on} onClick={() => setPreviewSignedIn(on)}
      class={cx('h-7 cursor-pointer rounded-full border-0 px-3 text-[0.8125rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
        previewSignedIn() === on ? 'bg-foreground text-background' : 'bg-transparent text-muted-foreground hover:text-foreground')}>{label}</button>
  )
  return (
    <div role="group" aria-label="Preview as" class="flex items-center gap-0.5 rounded-full border border-border bg-card p-0.5 shadow-[0_4px_16px_rgb(0_0_0/0.12)]">
      {opt(true, 'Signed in')}{opt(false, 'Signed out')}
    </div>
  )
}

/** The pill on its own, for the pages outside the dashboard shell (sign-in, invitations, previews). */
export const FloatingGoTo = () => {
  const loc = useLocation()
  return (
    <Show when={!docked()}>
      <div class="fixed bottom-4 right-4 z-40">
        <PillStack>
          <Show when={loc.pathname.replace(/^\/app/, '').startsWith('/preview/')}><SignedInToggle /></Show>
          <GoTo />
          <ThemePicker />
        </PillStack>
      </div>
    </Show>
  )
}
