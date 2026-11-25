// The shell: a sidebar on the paper canvas beside the work. At its head the mark and wordmark with the collapse
// control; under it the organization and workspace switcher; then labelled sections; at its foot who you are, with
// sign out. It collapses to icons (⌘B / Ctrl+B) and becomes a drawer on narrow windows.
//
// It is also the gate: nobody signed in goes to /sign-in (and comes back after), and somebody signed in with no
// organization is asked to create one.
import { createSignal, For, Match, onCleanup, onMount, Show, Suspense, Switch, type JSX, type ParentProps } from 'solid-js'
import { A, Navigate, useLocation, useNavigate } from '@solidjs/router'
import { Popover } from '@kobalte/core/popover'
import LogOut from 'lucide-solid/icons/log-out'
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
import ShieldCheck from 'lucide-solid/icons/shield-check'
import { account, authClient, isPlatformAdmin, roleLabel } from '../auth'
import { OrgSwitcher } from './OrgSwitcher'
import { Onboarding } from '../routes/AuthPages'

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
  // Shown only to platform administrators (see `sections` in Shell).
  { id: 'platform', label: 'Platform', items: [
    { href: '/admin', text: 'Admin', icon: ShieldCheck },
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

        {/* The organization and workspace you're working in. */}
        <div class={cx('shrink-0 pb-1 transition-[padding] duration-200 ease-linear', icons() ? 'px-1' : 'px-3')}>
          <OrgSwitcher compact={icons()} onPicked={() => setDrawer(false)} />
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
          <For each={SECTIONS.filter(s => s.id !== 'platform' || isPlatformAdmin())}>{s => (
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
          <AccountMenu compact={icons()} narrow={drawer()} />
        </div>
      </nav>

      <main id="main" class="relative min-h-0 min-w-0 flex-1 overflow-hidden md:pb-2 md:pr-2">
        <Suspense fallback={<p class="p-8 text-sm text-faint">Loading…</p>}>{props.children}</Suspense>
      </main>
    </div>
  )
}

/** The gate in front of the dashboard: a session, then an organization, then the shell. */
export function Gate(props: ParentProps) {
  const loc = useLocation()
  const next = () => encodeURIComponent(loc.pathname + loc.search)
  return (
    <Switch>
      <Match when={account.session().isPending}><div class="min-h-svh bg-background" aria-busy="true" /></Match>
      <Match when={!account.session().data}><Navigate href={`/sign-in?next=${next()}`} /></Match>
      <Match when={account.orgsLoading()}><div class="min-h-svh bg-background" aria-busy="true" /></Match>
      <Match when={!account.orgs()?.length}><Onboarding /></Match>
      <Match when={true}><Shell>{props.children}</Shell></Match>
    </Switch>
  )
}

/** Who you are, at the foot of the rail: opens a small menu with your address, Settings and Sign out. */
function AccountMenu(props: { compact: boolean; narrow: boolean }) {
  const nav = useNavigate()
  const [open, setOpen] = createSignal(false)
  const user = () => account.session().data?.user
  const name = () => user()?.name || user()?.email || 'Account'
  const signOut = async () => {
    setOpen(false)
    await authClient.signOut()
    await account.refresh()
    nav('/sign-in', { replace: true })
  }
  const ITEM = 'flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[0.875rem] font-medium text-muted-foreground no-underline outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent'
  return (
    <Popover open={open()} onOpenChange={setOpen} placement={props.narrow ? 'top-start' : 'right-end'} gutter={props.narrow ? 4 : 16}>
      <Popover.Trigger aria-label={props.compact ? `Account: ${name()}` : undefined}
        class={cx('flex w-full items-center gap-2.5 overflow-hidden text-left text-foreground outline-none transition-[padding,border-radius,background-color] duration-200 ease-linear hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring data-[expanded]:bg-foreground/[0.07]', props.compact ? 'rounded-[1.25rem] p-0' : 'rounded-lg p-1.5')}>
        <Avatar name={user()?.email ?? name()} />
        <span class={cx('min-w-0 flex-1', FADE, props.compact && 'opacity-0')}>
          <span class="block truncate text-[0.875rem] font-medium">{name()}</span>
          <span class="block truncate text-[0.75rem] text-muted-foreground/70">{[roleLabel(account.member()?.role), account.activeOrg()?.name].filter(Boolean).join(' · ')}</span>
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="z-50 w-64 rounded-xl bg-card p-1 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-150 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95">
          <div class="px-3 pb-2.5 pt-2">
            <div class="truncate text-[0.875rem] font-semibold">{name()}</div>
            <div class="truncate text-[0.75rem] text-muted-foreground">{user()?.email}</div>
          </div>
          <div class="mx-2 mb-1 h-px bg-foreground/[0.08]" />
          <A href="/settings" class={ITEM} onClick={() => setOpen(false)}><Settings class="size-4 shrink-0" stroke-width={1.75} />Settings</A>
          <button type="button" class={ITEM} onClick={signOut}><LogOut class="size-4 shrink-0" stroke-width={1.75} />Sign out</button>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  )
}
