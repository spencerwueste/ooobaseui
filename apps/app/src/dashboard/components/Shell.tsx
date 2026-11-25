// The shell: a sidebar on the paper canvas beside the work. At its head the mark and wordmark with the collapse
// control; then labelled sections; at its foot who you are. It collapses to icons (⌘B / Ctrl+B) and becomes a
// drawer on narrow windows.
import { createSignal, For, onCleanup, onMount, Show, Suspense, type JSX, type ParentProps } from 'solid-js'
import { A, useLocation } from '@solidjs/router'
import { Logo, Mark, cx } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { LANDING_URL } from '@base/config'
import PanelLeft from 'lucide-solid/icons/panel-left'
import LayoutDashboard from 'lucide-solid/icons/layout-dashboard'
import Inbox from 'lucide-solid/icons/inbox'
import ChartColumn from 'lucide-solid/icons/chart-column'
import Users from 'lucide-solid/icons/users'
import Settings from 'lucide-solid/icons/settings'
import BookOpen from 'lucide-solid/icons/book-open'
import Globe from 'lucide-solid/icons/globe'
import { CURRENT_USER } from '../stores/requests'

type Icon = (p: { class?: string; 'stroke-width'?: number }) => JSX.Element
type Item = { href: string; text: string; icon: Icon; end?: boolean; external?: boolean }
const SECTIONS: { id: string; label: string; items: Item[] }[] = [
  { id: 'main', label: 'Main', items: [
    { href: '/', text: 'Overview', icon: LayoutDashboard, end: true },
    { href: '/requests', text: 'Requests', icon: Inbox },
    { href: '/reports', text: 'Reports', icon: ChartColumn },
  ] },
  { id: 'workspace', label: 'Workspace', items: [
    { href: '/team', text: 'Team', icon: Users },
    { href: '/settings', text: 'Settings', icon: Settings },
  ] },
  { id: 'help', label: 'Help', items: [
    { href: '/docs', text: 'Docs', icon: BookOpen, external: true },
    { href: LANDING_URL, text: 'Website', icon: Globe, external: true },
  ] },
]

const ICON_BUTTON = 'flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
const FADE = 'transition-opacity duration-200 ease-linear'

export const [drawer, setDrawer] = createSignal(false)

export function Shell(props: ParentProps) {
  const [collapsed, setCollapsed] = createSignal(localStorage.getItem('base.rail.collapsed') === '1')
  const toggle = () => { const v = !collapsed(); setCollapsed(v); localStorage.setItem('base.rail.collapsed', v ? '1' : '0') }
  const loc = useLocation()
  const icons = () => collapsed() && !drawer()
  // The router's base is /app, so pathname here is the full path; compare against the app-relative href.
  const path = () => loc.pathname.replace(/^\/app/, '') || '/'
  const active = (i: Item) => !i.external && (i.end ? path() === i.href : path() === i.href || path().startsWith(i.href + '/'))

  const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); toggle() } }
  onMount(() => window.addEventListener('keydown', key))
  onCleanup(() => window.removeEventListener('keydown', key))

  return (
    <div class="flex h-full bg-background text-foreground">
      <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-2">Skip to content</a>
      <Show when={drawer()}><div class="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setDrawer(false)} /></Show>

      <nav aria-label="Main" class={cx('z-40 flex shrink-0 flex-col overflow-hidden bg-background transition-[width,transform] duration-200 ease-linear',
        'max-md:fixed max-md:inset-y-0 max-md:w-[18rem] max-md:shadow-xl md:static', icons() ? 'md:w-[3rem]' : 'md:w-[16rem]', drawer() ? 'max-md:translate-x-0' : 'max-md:-translate-x-full')}>
        <div class={cx('flex h-14 shrink-0 items-center transition-[padding] duration-200 ease-linear', icons() ? 'pl-0 pr-2' : 'pl-4 pr-3')}>
          <A href="/" aria-hidden={icons()} tabIndex={icons() ? -1 : 0} class={cx('flex min-w-0 flex-1 items-center overflow-hidden pr-1 text-foreground no-underline', FADE, icons() && 'pointer-events-none opacity-0')}>
            <Logo serif />
          </A>
          <button type="button" class={cx(ICON_BUTTON, 'max-md:hidden')} onClick={toggle}
            aria-label={icons() ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!icons()} title={`${icons() ? 'Expand' : 'Collapse'} sidebar (${/Mac/.test(navigator.userAgent) ? '⌘' : 'Ctrl+'}B)`}>
            <Show when={icons()} fallback={<PanelLeft class="size-[1.125rem]" stroke-width={1.75} />}><Mark class="size-6" /></Show>
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
          <For each={SECTIONS}>{s => (
            <div class="mb-3">
              <p class={cx('m-0 mb-1 flex h-5 items-center px-2.5 text-[0.75rem] font-medium uppercase tracking-[0.06em] text-muted-foreground/70 transition-[margin,opacity] duration-200 ease-linear', icons() && '-mt-6 mb-0 opacity-0')}>{s.label}</p>
              <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
                <For each={s.items}>{i => {
                  const cls = () => cx('flex items-center gap-2.5 overflow-hidden rounded-lg text-[0.9375rem] no-underline outline-none transition-[width,height,padding,background-color] focus-visible:ring-2 focus-visible:ring-ring',
                    icons() ? 'size-8 p-2' : 'px-2.5 py-2',
                    active(i) ? 'bg-foreground/[0.07] font-medium text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground')
                  const inner = <><i.icon class={cx('size-[1.0625rem] shrink-0', active(i) ? 'text-foreground' : 'text-foreground/55')} stroke-width={1.75} /><span class="truncate">{i.text}</span></>
                  return (
                    <li>
                      <Show when={!i.external} fallback={<a href={i.href} title={icons() ? i.text : undefined} class={cls()}>{inner}</a>}>
                        <A href={i.href} onClick={() => setDrawer(false)} aria-current={active(i) ? 'page' : undefined} title={icons() ? i.text : undefined} class={cls()}>{inner}</A>
                      </Show>
                    </li>
                  )
                }}</For>
              </ul>
            </div>
          )}</For>
        </div>

        <div class={cx('shrink-0 pb-3 pt-2 transition-[padding] duration-200 ease-linear', icons() ? 'px-1' : 'px-3')}>
          <A href="/settings" aria-label={icons() ? `Account: ${CURRENT_USER}` : undefined}
            class={cx('flex w-full items-center gap-2.5 overflow-hidden text-left text-foreground no-underline outline-none transition-[padding,border-radius,background-color] duration-200 ease-linear hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring', icons() ? 'rounded-[1.25rem] p-0' : 'rounded-lg p-1.5')}>
            <Avatar name={CURRENT_USER} />
            <span class={cx('min-w-0 flex-1', FADE, icons() && 'opacity-0')}>
              <span class="block truncate text-[0.875rem] font-medium">{CURRENT_USER}</span>
              <span class="block truncate text-[0.75rem] text-muted-foreground/70">Owner · Demo workspace</span>
            </span>
          </A>
        </div>
      </nav>

      <main id="main" class="relative min-h-0 min-w-0 flex-1 overflow-hidden md:pb-2 md:pr-2">
        <Suspense fallback={<p class="p-8 text-sm text-faint">Loading…</p>}>{props.children}</Suspense>
      </main>
    </div>
  )
}
