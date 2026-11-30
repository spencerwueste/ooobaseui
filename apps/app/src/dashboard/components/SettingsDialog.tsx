// Settings as a dialog over the page, laid out as the provider portal's (src/components/SettingsDialog.tsx there, after
// Pixposa's): the parts down the left, the one picked on the right. Opened from the profile card at the foot of the
// rail, or ⌘, / Ctrl+,.
import { For, Show, createEffect, createSignal, type JSX } from 'solid-js'
import { A, useNavigate } from '@solidjs/router'
import UserRound from 'lucide-solid/icons/user-round'
import Building2 from 'lucide-solid/icons/building'
import SlidersHorizontal from 'lucide-solid/icons/sliders-horizontal'
import Keyboard from 'lucide-solid/icons/keyboard'
import CreditCard from 'lucide-solid/icons/credit-card'
import X from 'lucide-solid/icons/x'
import LogOut from 'lucide-solid/icons/log-out'
import Users from 'lucide-solid/icons/users'
import Palette from 'lucide-solid/icons/palette'
import Bell from 'lucide-solid/icons/bell'
import { Brushatar, Button, Input, Segmented, cx } from '@base/ui'
import { Select } from '@base/ui/select'
import { account, authClient, canManage, isPlatformAdmin, roleLabel } from '../auth'
import { BillingPanel } from './BillingPanel'
import { TeamPanel } from '../routes/Team'
import { BrandPanel } from './BrandPanel'
import { NotificationsPanel } from './NotificationsPanel'
import { SETTINGS_TABS, closeSettings, openSettings, settingsTab, type SettingsTab } from '../stores/settings'

const isMac = /Mac/.test(navigator.userAgent)
const MOD = isMac ? '⌘' : 'Ctrl'

const TABS: Record<SettingsTab, { label: string; icon: (p: { class?: string; 'stroke-width'?: number }) => JSX.Element; blurb?: string }> = {
  account: { label: 'Account', icon: UserRound, blurb: 'Who you are signed in as.' },
  organization: { label: 'Organization', icon: Building2, blurb: 'The organization and workspace you’re working in.' },
  team: { label: 'Team', icon: Users, blurb: 'Who is in this organization, their roles and workspaces.' },
  brand: { label: 'Brand', icon: Palette, blurb: 'Name the product, give it a logo, and pick a theme made for what you’re building. It becomes the name and look of the app for everybody in this organization.' },
  billing: { label: 'Billing', icon: CreditCard, blurb: 'Your plan, what it costs, how you pay and what you’ve been invoiced.' },
  notifications: { label: 'Notifications', icon: Bell, blurb: 'What you’re told about, and whether by email or in your inbox. Yours alone, kept in this browser; nothing is emailed until a mail service is connected.' },
  preferences: { label: 'Preferences', icon: SlidersHorizontal, blurb: 'How this workspace behaves and looks. Nothing here is saved yet: the values last until reload.' },
  shortcuts: { label: 'Keyboard shortcuts', icon: Keyboard, blurb: 'Every key the app answers to.' },
}

/** Which parts this person sees: Organization needs one to be active, Billing somebody who administers it. */
const visible = () => SETTINGS_TABS.filter(t => (t === 'organization' || t === 'team' || t === 'brand' ? !!account.activeOrg() : t === 'billing' ? !!account.activeOrg() && canManage() : true))

function Card(props: { title?: string; children: JSX.Element }) {
  return (
    <section>
      <Show when={props.title}><h3 class="m-0 mb-2 text-[0.8125rem] font-medium text-muted-foreground">{props.title}</h3></Show>
      <div class="rounded-xl border border-border bg-card">{props.children}</div>
    </section>
  )
}
function Row(props: { label: string; children: JSX.Element; control?: boolean }) {
  return (
    <div class="flex items-center gap-4 border-t border-foreground/[0.05] px-5 py-3.5 first:border-t-0">
      <div class="min-w-0 flex-1 text-[0.8438rem] font-medium">{props.label}</div>
      <div class={cx('min-w-0 text-[0.8438rem] text-muted-foreground', props.control ? 'w-56 shrink-0' : 'truncate')}>{props.children}</div>
    </div>
  )
}

function Account() {
  const nav = useNavigate()
  const user = () => account.session().data?.user
  const signOut = async () => {
    closeSettings()
    await authClient.signOut()
    await account.refresh()
    nav('/sign-in', { replace: true })
  }
  return (
    <div class="flex flex-col gap-6">
      <Card>
        <Row label="Name">{user()?.name || '—'}</Row>
        <Row label="Email">{user()?.email ?? '—'}</Row>
        <Show when={isPlatformAdmin()}><Row label="Platform">Administrator</Row></Show>
      </Card>
      <div><Button onClick={signOut}><LogOut class="size-4" stroke-width={1.75} />Sign out</Button></div>
    </div>
  )
}

function Organization() {
  const o = () => account.activeOrg()!
  const links = () => [
    ...(isPlatformAdmin() ? [{ href: '/admin', text: 'Admin', hint: 'Every organization and person on the platform' }] : []),
  ]
  return (
    <div class="flex flex-col gap-6">
      <Card>
        <div class="flex items-center gap-3 px-5 py-4">
          <Brushatar seed={o().id} class="size-10" />
          <div class="min-w-0">
            <div class="truncate text-[0.9375rem] font-medium">{o().name}</div>
            <div class="truncate text-[0.75rem] text-muted-foreground">{roleLabel(o().role)}{canManage() ? ' · administers' : ''}</div>
          </div>
        </div>
        <Row label="Workspace">{account.activeWorkspace()?.name ?? '—'}</Row>
        <Row label="Workspaces you can open">{String(o().workspaces.length)}</Row>
      </Card>
      <Card title="Manage">
        <For each={links()}>{l => (
          <A href={l.href} onClick={closeSettings} class="flex items-center gap-4 border-t border-foreground/[0.05] px-5 py-3 text-foreground no-underline first:border-t-0 hover:bg-foreground/[0.03]">
            <span class="min-w-0 flex-1"><span class="block text-[0.8438rem] font-medium">{l.text}</span><span class="block text-[0.75rem] text-muted-foreground">{l.hint}</span></span>
            <span class="text-faint" aria-hidden="true">→</span>
          </A>
        )}</For>
      </Card>
      <p class="m-0 text-[0.75rem] text-muted-foreground">Switch organization or workspace from the card at the top of the sidebar.</p>
    </div>
  )
}

// Module-level so the values outlive closing and reopening the dialog (still nothing is saved past a reload).
const [zone, setZone] = createSignal('America/Los_Angeles')
const [density, setDensity] = createSignal<'comfortable' | 'compact'>('comfortable')
const [display, setDisplay] = createSignal<string | null>(null)

function Preferences() {
  const name = () => display() ?? account.activeWorkspace()?.name ?? account.activeOrg()?.name ?? ''
  return (
    <div class="flex flex-col gap-6">
      <Card title="Workspace">
        <Row label="Workspace name" control><Input aria-label="Workspace name" value={name()} onInput={e => setDisplay(e.currentTarget.value)} /></Row>
        <Row label="Time zone" control>
          <Select value={zone()} onChange={e => setZone(e.currentTarget.value)} aria-label="Time zone">
            <option value="America/Los_Angeles">Pacific (Los Angeles)</option>
            <option value="America/New_York">Eastern (New York)</option>
            <option value="Europe/London">London</option>
            <option value="Asia/Tokyo">Tokyo</option>
          </Select>
        </Row>
      </Card>
      <Card title="Appearance">
        <Row label="Table density">
          <Segmented label="Table density" value={density()} onChange={setDensity} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </Row>
      </Card>
    </div>
  )
}

const SHORTCUTS = [
  { keys: [MOD, 'B'], does: 'Collapse or expand the sidebar' },
  { keys: [MOD, ','], does: 'Open Settings' },
  { keys: ['Esc'], does: 'Close a menu or this dialog' },
]
function Shortcuts() {
  return (
    <Card>
      <For each={SHORTCUTS}>{s => (
        <div class="flex items-center gap-4 border-t border-foreground/[0.05] px-5 py-2.5 text-[0.8438rem] first:border-t-0">
          <span class="min-w-0 flex-1">{s.does}</span>
          <span class="flex gap-1"><For each={s.keys}>{k => <kbd class="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border bg-card px-1.5 font-sans text-[0.75rem] font-medium shadow-[0_1px_0_rgb(0_0_0/0.06)]">{k}</kbd>}</For></span>
        </div>
      )}</For>
    </Card>
  )
}

export function SettingsDialog() {
  let el!: HTMLDialogElement
  // A part this person may not see falls back to Account.
  const tab = () => { const t = settingsTab(); return t && visible().includes(t) ? t : t ? 'account' : null }
  createEffect(() => { if (tab() && !el.open) el.showModal(); else if (!tab() && el.open) el.close() })
  return (
    <dialog ref={el} aria-label="Settings" onClose={() => { if (settingsTab()) closeSettings() }} onClick={e => { if (e.target === el) closeSettings() }}
      class="m-auto h-[calc(100svh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[min(82vw,64rem)] overflow-hidden rounded-2xl border border-border bg-background p-0 text-foreground shadow-xl max-sm:max-w-none">
      <Show when={tab()}>{t => (
        <div class="flex h-full flex-col">
          <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 class="m-0 font-serif text-lg font-normal">Settings</h2>
            <Button variant="ghost" size="sm" aria-label="Close" onClick={closeSettings}><X class="size-4" stroke-width={1.75} /></Button>
          </div>
          <div class="flex min-h-0 flex-1 flex-col sm:flex-row">
            <nav aria-label="Settings" class="flex shrink-0 gap-0.5 overflow-x-auto border-b border-border p-2 sm:w-56 sm:flex-col sm:border-b-0 sm:border-r sm:p-3">
              <For each={visible()}>{id => {
                const T = TABS[id]
                return (
                  <button type="button" onClick={() => openSettings(id)} aria-current={id === t() ? 'page' : undefined}
                    class={cx('flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[0.875rem] transition-colors hover:bg-foreground/[0.05]',
                      id === t() ? 'bg-foreground/[0.07] font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                    <T.icon class="size-4 shrink-0" stroke-width={1.75} />{T.label}
                  </button>
                )
              }}</For>
            </nav>
            <div class="min-h-0 min-w-0 flex-1 overflow-y-auto px-6 pb-10 pt-5">
              <div class="flex flex-col gap-6">
                <div>
                  <h2 class="m-0 text-[1.0625rem] font-medium">{TABS[t()].label}</h2>
                  <Show when={TABS[t()].blurb}><p class="m-0 mt-1 text-[0.8438rem] text-muted-foreground">{TABS[t()].blurb}</p></Show>
                </div>
                {t() === 'account' ? <Account /> : t() === 'organization' ? <Organization /> : t() === 'team' ? <TeamPanel /> : t() === 'brand' ? <BrandPanel /> : t() === 'billing' ? <BillingPanel /> : t() === 'notifications' ? <NotificationsPanel /> : t() === 'preferences' ? <Preferences /> : <Shortcuts />}
              </div>
            </div>
          </div>
        </div>
      )}</Show>
    </dialog>
  )
}
