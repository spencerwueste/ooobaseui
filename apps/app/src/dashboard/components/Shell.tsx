// The shell: a sidebar on the paper canvas beside the work. At its head the mark and wordmark with the collapse
// control; under it the organization and workspace switcher; then labelled sections; at its foot who you are, with
// sign out. It collapses to icons (⌘B / Ctrl+B) and becomes a drawer on narrow windows.
//
// It is also the gate: nobody signed in goes to /sign-in (and comes back after), and somebody signed in with no
// organization is asked to create one, and an administrator whose organization has no plan picks one.
import { createSignal, For, Match, onCleanup, onMount, Show, Suspense, Switch, type JSX, type ParentProps } from 'solid-js'
import { A, Navigate, useLocation, useNavigate } from '@solidjs/router'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import LogOut from 'lucide-solid/icons/log-out'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import { cx } from '@base/ui'
import { BrandLogo } from './BrandMark'
import { Avatar } from '@base/ui/avatar'
import { LANDING_URL } from '@base/config'
import PanelLeft from 'lucide-solid/icons/panel-left'
import LayoutDashboard from 'lucide-solid/icons/layout-dashboard'
import Inbox from 'lucide-solid/icons/inbox'
import ListChecks from 'lucide-solid/icons/list-checks'
import ChartColumn from 'lucide-solid/icons/chart-column'
import Users from 'lucide-solid/icons/users'
import Plug from 'lucide-solid/icons/plug'
import KeyRound from 'lucide-solid/icons/key-round'
import Workflow from 'lucide-solid/icons/workflow'
import Sparkles from 'lucide-solid/icons/sparkles'
import Shapes from 'lucide-solid/icons/shapes'
import Settings from 'lucide-solid/icons/settings'
import BookOpen from 'lucide-solid/icons/book-open'
import Globe from 'lucide-solid/icons/globe'
import ShieldCheck from 'lucide-solid/icons/shield-check'
import Eye from 'lucide-solid/icons/eye'
import { account, authClient, canManage, isPlatformAdmin, roleLabel } from '../auth'
import { OrgSwitcher } from './OrgSwitcher'
import { SettingsDialog } from './SettingsDialog'
import { openSettings } from '../stores/settings'
import { inbox } from '../stores/inbox'
import { Onboarding } from '../routes/AuthPages'
import PlanOnboarding from '../routes/PlanOnboarding'
import { billing, welcoming } from '../stores/billing'
import { Inspector } from '../inspect/Inspector'
import { AskLayer } from '../ask/AskLayer'

type Icon = (p: { class?: string; 'stroke-width'?: number }) => JSX.Element
type Item = { href: string; text: string; icon: Icon; end?: boolean; external?: boolean; badge?: () => number }
const SECTIONS: { id: string; label: string; items: Item[] }[] = [
  { id: 'main', label: 'Main', items: [
    { href: '/', text: 'Overview', icon: LayoutDashboard, end: true },
    { href: '/inbox', text: 'Inbox', icon: Inbox, badge: () => inbox.unread() },
    { href: '/requests', text: 'Requests', icon: ListChecks },
    { href: '/reports', text: 'Reports', icon: ChartColumn },
    { href: '/builder', text: 'Builder', icon: Workflow },
    { href: '/assistant', text: 'Assistant', icon: Sparkles },
    { href: '/logos', text: 'Logos', icon: Shapes },
  ] },
  { id: 'org', label: 'Organization', items: [
    { href: '/people', text: 'People', icon: Users },
    { href: '/connections', text: 'Connections', icon: Plug },
    { href: '/developers', text: 'Developers', icon: KeyRound },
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
/** A row of the account menu: muted until highlighted (pointer or arrow keys). */
const MENU_ITEM = 'flex h-9 cursor-default select-none items-center gap-2.5 rounded-[10px] px-3 text-[0.875rem] font-medium text-muted-foreground outline-none transition-colors duration-150 data-[highlighted]:bg-accent data-[highlighted]:text-foreground'
const FADE = 'transition-opacity duration-200 ease-linear'

export const [drawer, setDrawer] = createSignal(false)

export function Shell(props: ParentProps) {
  const [collapsed, setCollapsed] = createSignal(localStorage.getItem('base.rail.collapsed') === '1')
  // While the rail is moving, names clip like the logo instead of growing an ellipsis as they're squeezed.
  const [moving, setMoving] = createSignal(false)
  const toggle = () => { const v = !collapsed(); setMoving(true); setCollapsed(v); localStorage.setItem('base.rail.collapsed', v ? '1' : '0') }
  // UI preferences only. Which sections are folded away, remembered across reloads.
  const [shut, setShut] = createSignal<Record<string, boolean>>(JSON.parse(localStorage.getItem('base.rail.sections') || '{}'))
  const fold = (id: string, v: boolean) => { const next = { ...shut(), [id]: v }; setShut(next); localStorage.setItem('base.rail.sections', JSON.stringify(next)) }
  const loc = useLocation()
  const icons = () => collapsed() && !drawer()
  const clip = () => icons() || moving()
  // The router's base is /app, so pathname here is the full path; compare against the app-relative href.
  const path = () => loc.pathname.replace(/^\/app/, '') || '/'
  const active = (i: Item) => !i.external && (i.end ? path() === i.href : path() === i.href || path().startsWith(i.href + '/'))

  const key = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey)) return
    if (e.key.toLowerCase() === 'b') { e.preventDefault(); toggle() }
    else if (e.key === ',') { e.preventDefault(); openSettings('account') }
  }
  onMount(() => window.addEventListener('keydown', key))
  onCleanup(() => window.removeEventListener('keydown', key))

  return (
    <div class="backdrop flex h-full bg-background text-foreground">
      <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-2">Skip to content</a>
      <Show when={drawer()}><div class="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setDrawer(false)} /></Show>

      <nav aria-label="Main" onTransitionEnd={e => e.target === e.currentTarget && e.propertyName === 'width' && setMoving(false)} class={cx('z-40 flex shrink-0 flex-col overflow-hidden bg-background md:bg-transparent transition-[width,transform] duration-200 ease-linear',
        'max-md:fixed max-md:inset-y-0 max-md:w-[18rem] max-md:shadow-xl md:static', icons() ? 'md:w-[3rem]' : 'md:w-[16rem]', drawer() ? 'max-md:translate-x-0' : 'max-md:-translate-x-full')}>
        <div class={cx('flex h-12 shrink-0 items-center transition-[padding] duration-200 ease-linear', icons() ? 'pl-0 pr-2' : 'pl-[1.125rem] pr-3')}>
          <A href="/" aria-hidden={icons()} tabIndex={icons() ? -1 : 0} class={cx('flex min-w-0 flex-1 items-center overflow-hidden pr-1 text-foreground no-underline', FADE, icons() && 'pointer-events-none opacity-0')}>
            <BrandLogo />
          </A>
          <button type="button" class={cx(ICON_BUTTON, 'max-md:hidden')} onClick={toggle}
            aria-label={icons() ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!icons()} title={`${icons() ? 'Expand' : 'Collapse'} sidebar (${/Mac/.test(navigator.userAgent) ? '⌘' : 'Ctrl+'}B)`}>
            <PanelLeft class="size-[1.125rem]" stroke-width={1.75} />
          </button>
        </div>

        {/* The organization and workspace you're working in. */}
        <div class={cx('shrink-0 pb-1 transition-[padding] duration-200 ease-linear', icons() ? 'px-1' : 'px-2')}>
          <OrgSwitcher compact={icons()} clip={clip()} onPicked={() => setDrawer(false)} />
        </div>

        {/* Collapsing only narrows the rail and fades the words, as the logo does: rows keep their size, and the
            padding moves so each icon lands on the centre of the 3rem rail (0.34375 + 0.625 + 1.0625/2 = 1.5rem). */}
        <div class={cx('min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3 transition-[padding] duration-200 ease-linear', icons() ? 'px-[0.34375rem]' : 'px-2')}>
          {/* Sections: a quiet small-caps heading that folds its items away, remembered across reloads. Forced open
              when the rail is icons only, since the heading is faded out then and would take its icons with it. */}
          <For each={SECTIONS.filter(s => s.id !== 'platform' || isPlatformAdmin())}>{s => {
            const open = () => icons() || !shut()[s.id]
            return (
            <div class="mb-3">
              <button type="button" aria-expanded={open()} onClick={() => fold(s.id, open())}
                class={cx('group/label mb-1 flex h-5 w-full items-center gap-1 rounded-md px-2.5 text-[0.75rem] font-medium uppercase tracking-[0.06em] text-muted-foreground/60 outline-none hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring', FADE, icons() && 'pointer-events-none opacity-0')}
                tabIndex={icons() ? -1 : 0}>
                <span>{s.label}</span>
                <ChevronDown class={cx('size-3 transition-[opacity,transform] duration-150', open() ? 'opacity-0 group-hover/label:opacity-100 group-focus-visible/label:opacity-100' : '-rotate-90 opacity-100')} />
              </button>
              <Show when={open()}>
              <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
                <For each={s.items}>{i => {
                  const cls = () => cx('flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.9375rem] no-underline outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    active(i) ? 'bg-foreground/[0.07] font-medium text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground')
                  const inner = <><i.icon class={cx('size-[1.0625rem] shrink-0', active(i) ? 'text-foreground' : 'text-foreground/55')} stroke-width={1.75} />
                    <span class={cx('flex min-w-0 flex-1 items-center', FADE, icons() && 'opacity-0')}>{i.text}
                      <Show when={i.badge?.()}>{n => <span class="count ml-auto rounded-md px-1.5 font-mono text-[0.6875rem] text-muted-foreground" aria-label={`${n()} unread`}>{n()}</span>}</Show>
                    </span></>
                  return (
                    <li>
                      <Show when={!i.external} fallback={<a href={i.href} title={icons() ? i.text : undefined} class={cls()}>{inner}</a>}>
                        <A href={i.href} onClick={() => setDrawer(false)} aria-current={active(i) ? 'page' : undefined} title={icons() ? i.text : undefined} class={cls()}>{inner}</A>
                      </Show>
                    </li>
                  )
                }}</For>
              </ul>
              </Show>
            </div>
            )
          }}</For>
        </div>

        <div class={cx('shrink-0 pb-3 pt-2 transition-[padding] duration-200 ease-linear', icons() ? 'px-1' : 'px-3')}>
          <AccountMenu compact={icons()} clip={clip()} narrow={drawer()} />
        </div>
      </nav>

      <main id="main" class="relative min-h-0 min-w-0 flex-1 overflow-hidden md:pb-2 md:pr-2">
        <Suspense fallback={<p data-page-loading class="p-8 text-sm text-faint">Loading…</p>}>{props.children}</Suspense>
        <Inspector />
        <AskLayer />
      </main>
      <SettingsDialog />
    </div>
  )
}

/** The gate in front of the dashboard: a session, then an organization, then the shell. */
export function Gate(props: ParentProps) {
  const loc = useLocation()
  const next = () => encodeURIComponent(loc.pathname + loc.search)
  return (
    <>
      <Switch>
        <Match when={account.session().isPending}><div class="min-h-svh bg-background" aria-busy="true" /></Match>
        <Match when={!account.session().data}><Navigate href={`/sign-in?next=${next()}`} /></Match>
        <Match when={account.orgsLoading()}><div class="min-h-svh bg-background" aria-busy="true" /></Match>
        <Match when={!account.orgs()?.length}><Onboarding /></Match>
      {/* An organization with no plan yet: whoever administers it picks (and pays for) one first. */}
      <Match when={welcoming() || (!!account.activeOrg() && canManage() && !billing.current())}><PlanOnboarding /></Match>
        <Match when={true}><Shell>{props.children}</Shell></Match>
      </Switch>
      <ImpersonationBanner />
    </>
  )
}

/** Shown on every page while a platform administrator is signed in as somebody else, so it cannot be forgotten. */
function ImpersonationBanner() {
  const [error, setError] = createSignal('')
  const user = () => account.session().data?.user
  return (
    <Show when={account.impersonating()}>
      <div role="status" class="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-foreground py-2 pl-4 pr-2 text-sm text-background shadow-lg">
        <Eye class="size-4 shrink-0" />
        <span class="truncate">{error() || <>Signed in as <strong>{user()?.email ?? user()?.name ?? 'another user'}</strong></>}</span>
        <button type="button" class="h-7 shrink-0 rounded-full bg-background px-3 text-[0.8125rem] font-medium text-foreground hover:bg-background/85"
          onClick={() => account.stopImpersonating().catch(e => setError((e as Error).message))}>Stop</button>
      </div>
    </Show>
  )
}

/** Who you are, at the foot of the rail. A Kobalte menu, portalled out of the rail so it opens beside it (and is never
 *  clipped by it), as the provider portal's account card does: your address, Settings and Log out. */
function AccountMenu(props: { compact: boolean; clip: boolean; narrow: boolean }) {
  const nav = useNavigate()
  const user = () => account.session().data?.user
  const name = () => user()?.name || user()?.email || 'Account'
  const signOut = async () => {
    await authClient.signOut()
    await account.refresh()
    nav('/sign-in', { replace: true })
  }
  return (
    <DropdownMenu modal={false} placement={props.narrow ? 'top-start' : 'right-end'} gutter={props.narrow ? 4 : 16}>
      <DropdownMenu.Trigger aria-label={props.compact ? `Account: ${name()}` : undefined}
        class={cx('flex w-full items-center gap-2.5 overflow-hidden text-left text-foreground outline-none transition-[padding,border-radius,background-color] duration-200 ease-linear hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring data-[expanded]:bg-foreground/[0.07]', props.compact ? 'rounded-[1.25rem] p-0' : 'rounded-lg p-1.5')}>
        <Avatar name={user()?.email ?? name()} />
        <span class={cx('min-w-0 flex-1', FADE, props.compact && 'opacity-0')}>
          <span class={cx('block truncate text-[0.875rem] font-medium', props.clip && 'text-clip')}>{name()}</span>
          <span class={cx('block truncate text-[0.75rem] text-muted-foreground/70', props.clip && 'text-clip')}>{[roleLabel(account.member()?.role), account.activeOrg()?.name].filter(Boolean).join(' · ')}</span>
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        {/* Hairline ring, soft shadow, a 150ms fade and scale from the card's corner. */}
        <DropdownMenu.Content
          class="z-50 w-64 origin-(--kb-menu-content-transform-origin) rounded-xl bg-card p-1 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-150 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95 motion-reduce:animate-none">
          <div class="px-3 pb-2.5 pt-2">
            <div class="truncate text-[0.875rem] font-semibold">{name()}</div>
            <div class="truncate text-[0.75rem] text-muted-foreground">{user()?.email}</div>
          </div>
          <DropdownMenu.Separator class="mx-2 mb-1 border-foreground/[0.08]" />
          <DropdownMenu.Item class={MENU_ITEM} onSelect={() => openSettings('account')}>
            <Settings class="size-4 shrink-0" stroke-width={1.75} /><span class="flex-1">Settings</span>
            <span class="text-[0.75rem] tracking-widest text-muted-foreground">{/Mac/.test(navigator.userAgent) ? '⌘,' : 'Ctrl+,'}</span>
          </DropdownMenu.Item>
          <DropdownMenu.Item class={MENU_ITEM} onSelect={signOut}><LogOut class="size-4 shrink-0" stroke-width={1.75} />Log out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu>
  )
}
