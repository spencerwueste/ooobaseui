// The inbox, after Linear's: notifications about requests on the left, the request they are about on the right. Open
// one and it is read; archive it (E) when you're done, or snooze it until later. J / K step through the list, U flips
// read and unread. The selected notification lives in ?n= so a link opens it.
import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import { useSearchParams } from '@solidjs/router'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import { Avatar } from '@base/ui/avatar'
import { Segmented, cx } from '@base/ui'
import Archive from 'lucide-solid/icons/archive'
import AlarmClock from 'lucide-solid/icons/alarm-clock'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import Check from 'lucide-solid/icons/check'
import Ellipsis from 'lucide-solid/icons/ellipsis'
import InboxIcon from 'lucide-solid/icons/inbox'
import Mail from 'lucide-solid/icons/mail'
import MailOpen from 'lucide-solid/icons/mail-open'
import { Page } from '../components/Page'
import { RequestHeader, RequestDetails, RequestNotes } from '../components/RequestParts'
import { RequestActivity } from '../components/RequestActivity'
import { ActivityToggle } from '../components/ActivityToggle'
import { activityOpen } from '../stores/activityPanel'
import { requests, loaded, edit, setNotes, comments, currentUser, postComment, editComment, deleteComment } from '../stores/requests'
import { inbox, type Notice } from '../stores/inbox'

/** "13min", "4h", "3d": the list's right edge, as Linear's. */
function short(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (m < 60) return `${m}min`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.round(h / 24)
  return d < 60 ? `${d}d` : new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const firstName = (n: string) => n.split(/\s+/)[0]
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
/** The notification's second line: who did what. */
const line = (n: Notice) => n.kind === 'overdue' ? 'Overdue' : `${firstName(n.who)} ${lower(n.what)}`

const at = (days: number, hour?: number) => {
  const d = new Date(Date.now() + days * 86_400_000)
  if (hour !== undefined) d.setHours(hour, 0, 0, 0)
  return d
}
const SNOOZE = [
  { label: 'An hour from now', until: () => new Date(Date.now() + 3_600_000) },
  { label: 'Tomorrow', until: () => at(1, 9) },
  { label: 'Next week', until: () => { const d = at((8 - new Date().getDay()) % 7 || 7, 9); return d } },
  { label: 'A month from now', until: () => at(30, 9) },
]
const whenText = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

const ICON_BUTTON = 'grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[expanded]:bg-foreground/[0.07]'
const MENU_ITEM = 'flex h-9 cursor-default select-none items-center gap-2.5 rounded-[10px] px-3 text-[0.8125rem] text-muted-foreground outline-none data-[highlighted]:bg-accent data-[highlighted]:text-foreground'
const MENU = 'z-50 min-w-64 origin-(--kb-menu-content-transform-origin) rounded-xl bg-card p-1 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-150 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95'

function SnoozeMenu(p: { notice: Notice; onSnoozed: () => void }) {
  return (
    <DropdownMenu placement="bottom-end" gutter={4}>
      <DropdownMenu.Trigger class={ICON_BUTTON} aria-label="Snooze" title="Snooze" onClick={e => e.stopPropagation()}>
        <AlarmClock class="size-4" stroke-width={1.75} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content class={MENU}>
          <div class="truncate px-3 pb-1.5 pt-2 text-[0.75rem] text-muted-foreground">Snooze · {p.notice.requestId}</div>
          <For each={SNOOZE}>{o => (
            <DropdownMenu.Item class={MENU_ITEM} onSelect={() => { inbox.snooze(p.notice.id, o.until()); p.onSnoozed() }}>
              <AlarmClock class="size-4 shrink-0" stroke-width={1.75} />
              <span class="flex-1 text-foreground">{o.label}</span>
              <span class="font-mono text-[0.6875rem]">{whenText(o.until())}</span>
            </DropdownMenu.Item>
          )}</For>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu>
  )
}

const KEY_HINT = 'ml-auto font-mono text-[0.6875rem] text-faint'

/** A row's actions, behind three dots: read / unread, snooze (a submenu), archive. */
function RowMenu(p: { notice: Notice; read: boolean; onRead: () => void; onArchive: () => void; onSnoozed: () => void }) {
  return (
    <DropdownMenu placement="bottom-end" gutter={4}>
      <DropdownMenu.Trigger class={cx(ICON_BUTTON, 'bg-card shadow-sm ring-1 ring-foreground/10')} aria-label="Notification actions" title="More" onClick={e => e.stopPropagation()}>
        <Ellipsis class="size-4" stroke-width={1.75} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content class={cx(MENU, 'min-w-52')} onClick={e => e.stopPropagation()}>
          <DropdownMenu.Item class={MENU_ITEM} onSelect={p.onRead}>
            <Show when={p.read} fallback={<MailOpen class="size-4 shrink-0" stroke-width={1.75} />}><Mail class="size-4 shrink-0" stroke-width={1.75} /></Show>
            <span class="text-foreground">{p.read ? 'Mark as unread' : 'Mark as read'}</span><span class={KEY_HINT}>U</span>
          </DropdownMenu.Item>
          <DropdownMenu.Sub gutter={4}>
            <DropdownMenu.SubTrigger class={cx(MENU_ITEM, 'data-[expanded]:bg-accent')}>
              <AlarmClock class="size-4 shrink-0" stroke-width={1.75} />
              <span class="text-foreground">Snooze</span><ChevronRight class="ml-auto size-3.5" stroke-width={1.75} />
            </DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent class={MENU} onClick={e => e.stopPropagation()}>
                <For each={SNOOZE}>{o => (
                  <DropdownMenu.Item class={MENU_ITEM} onSelect={() => { inbox.snooze(p.notice.id, o.until()); p.onSnoozed() }}>
                    <span class="flex-1 text-foreground">{o.label}</span>
                    <span class="font-mono text-[0.6875rem]">{whenText(o.until())}</span>
                  </DropdownMenu.Item>
                )}</For>
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
          <DropdownMenu.Item class={MENU_ITEM} onSelect={p.onArchive}>
            <Archive class="size-4 shrink-0" stroke-width={1.75} />
            <span class="text-foreground">Archive</span><span class={KEY_HINT}>E</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu>
  )
}

export default function Inbox() {
  const [search, setSearch] = useSearchParams<{ n?: string }>()
  const [filter, setFilter] = createSignal<'all' | 'unread'>('all')
  const list = createMemo(() => filter() === 'unread' ? inbox.visible().filter(n => !inbox.isRead(n.id) || n.id === search.n) : inbox.visible())
  const selected = () => inbox.visible().find(n => n.id === search.n)
  const req = () => { const s = selected(); return s ? requests.find(r => r.id === s.requestId) : undefined }
  const select = (id?: string) => setSearch({ n: id }, { replace: true })

  // Opening a notification reads it.
  createEffect(() => { const s = selected(); if (s && !inbox.isRead(s.id)) inbox.setRead(s.id, true) })

  /** After archiving or snoozing the open one, move to its neighbour so you can keep going. */
  const next = (id: string) => {
    const l = list(), i = l.findIndex(n => n.id === id)
    return l[i + 1]?.id ?? l[i - 1]?.id
  }
  const archive = (id: string) => { const to = search.n === id ? next(id) : search.n; inbox.archive(id); select(to) }
  const step = (d: 1 | -1) => {
    const l = list(); if (!l.length) return
    const i = l.findIndex(n => n.id === search.n)
    select(l[Math.min(l.length - 1, Math.max(0, i < 0 ? 0 : i + d))].id)
    queueMicrotask(() => document.querySelector('[data-inbox-row][aria-current="true"]')?.scrollIntoView({ block: 'nearest' }))
  }

  const key = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, [contenteditable="true"], [role="menu"]')) return
    const k = e.key.toLowerCase()
    if (k === 'j' || e.key === 'ArrowDown') { e.preventDefault(); step(1) }
    else if (k === 'k' || e.key === 'ArrowUp') { e.preventDefault(); step(-1) }
    else if (k === 'e' && search.n) { e.preventDefault(); archive(search.n) }
    else if (k === 'u' && search.n) { e.preventDefault(); inbox.setRead(search.n, !inbox.isRead(search.n)) }
    else if (e.key === 'Escape' && search.n) select(undefined)
  }
  onMount(() => window.addEventListener('keydown', key))
  onCleanup(() => window.removeEventListener('keydown', key))

  return (
    <Page crumbs={[{ label: 'Inbox' }]} count={inbox.unread()}
      trail={<Segmented label="Show" value={filter()} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread${inbox.unread() ? ` · ${inbox.unread()}` : ''}` }]} />}
      actions={
        <>
        <Show when={selected() && req()}>
          <button type="button" class={cx(ICON_BUTTON, 'md:hidden')} aria-label="Back to the list" onClick={() => select(undefined)}>←</button>
          <a href={`/app/requests/${req()!.id}`} class="shrink-0 rounded-md px-2 py-1 text-[0.8125rem] text-muted-foreground no-underline hover:bg-foreground/[0.05] hover:text-foreground">Open request</a>
          <SnoozeMenu notice={selected()!} onSnoozed={() => select(next(selected()!.id))} />
          <button type="button" class={ICON_BUTTON} title="Archive (E)" aria-label="Archive" onClick={() => archive(selected()!.id)}>
            <Check class="size-4" stroke-width={1.75} />
          </button>
        </Show>
        <DropdownMenu placement="bottom-end" gutter={4}>
          <DropdownMenu.Trigger class={cx(ICON_BUTTON, 'size-8')} aria-label="Inbox actions"><Ellipsis class="size-4" stroke-width={1.75} /></DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content class={MENU}>
              <DropdownMenu.Item class={MENU_ITEM} onSelect={inbox.markAllRead}><MailOpen class="size-4" stroke-width={1.75} />Mark all as read</DropdownMenu.Item>
              <DropdownMenu.Item class={MENU_ITEM} onSelect={() => { inbox.archiveRead(); if (search.n && inbox.isRead(search.n)) select(undefined) }}><Archive class="size-4" stroke-width={1.75} />Archive all read</DropdownMenu.Item>
              <DropdownMenu.Separator class="mx-2 my-1 border-foreground/[0.08]" />
              <DropdownMenu.Item class={MENU_ITEM} onSelect={inbox.reset}><InboxIcon class="size-4" stroke-width={1.75} />Restore the demo inbox</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu>
        <Show when={selected() && req()}><ActivityToggle /></Show>
        </>
      }>
      <div class="grid h-full md:grid-cols-[17rem_minmax(0,1fr)]">
        {/* The list. On narrow windows it gives way to the open notification. */}
        <section aria-label="Notifications" class={cx('flex min-h-0 flex-col border-border md:border-r', search.n && 'max-md:hidden')}>
          <Show when={loaded()} fallback={<p class="p-4 text-sm text-faint">Loading…</p>}>
            <Show when={list().length} fallback={
              <div class="grid flex-1 place-items-center p-8 text-center text-[0.8125rem] text-muted-foreground">
                <div><InboxIcon class="mx-auto mb-3 size-10 text-faint" stroke-width={1.25} />{filter() === 'unread' ? 'No unread notifications' : 'No notifications'}</div>
              </div>
            }>
              <ul class="m-0 min-h-0 flex-1 list-none overflow-y-auto p-1.5">
                <For each={list()}>{n => {
                  const r = () => requests.find(x => x.id === n.requestId)
                  const read = () => inbox.isRead(n.id)
                  const current = () => search.n === n.id
                  return (
                    <li data-inbox-row aria-current={current()} onClick={() => select(n.id)}
                      class={cx('group/row relative flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors', current() ? 'bg-foreground/[0.07]' : 'hover:bg-foreground/[0.04]')}>
                      <Show when={n.kind === 'overdue'} fallback={<Avatar name={n.who} class="size-8 shrink-0" />}>
                        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive"><AlarmClock class="size-4" stroke-width={1.75} /></span>
                      </Show>
                      <button type="button" class="min-w-0 flex-1 text-left outline-none" aria-label={`${r()?.title ?? n.requestId}: ${line(n)}`}>
                        <span class="flex items-center gap-1.5">
                          <Show when={!read()}><span class="size-1.5 shrink-0 rounded-full bg-info" aria-label="Unread" /></Show>
                          <span class={cx('truncate text-[0.8125rem]', read() ? 'text-muted-foreground' : 'font-medium text-foreground')}>{n.requestId} {r()?.title}</span>
                        </span>
                        <span class={cx('block truncate text-[0.75rem]', n.kind === 'overdue' ? 'text-destructive' : 'text-muted-foreground', read() && 'opacity-75')}>{line(n)}</span>
                      </button>
                      <span class="shrink-0 font-mono text-[0.6875rem] text-muted-foreground group-hover/row:invisible group-focus-within/row:invisible" title={new Date(n.at).toLocaleString()}>{short(n.at)}</span>
                      {/* Row actions, over the time on hover. */}
                      <span class="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[data-expanded]]:opacity-100">
                        <RowMenu notice={n} read={read()} onRead={() => inbox.setRead(n.id, !read())} onArchive={() => archive(n.id)} onSnoozed={() => { if (current()) select(next(n.id)) }} />
                      </span>
                    </li>
                  )
                }}</For>
              </ul>
            </Show>
          </Show>
        </section>

        {/* The request the open notification is about, as its own page shows it. */}
        <section aria-label="Notification" class={cx('min-h-0 min-w-0', !search.n && 'max-md:hidden')}>
          <Show when={selected() && req()} fallback={
            <div class="grid h-full place-items-center p-8 text-center text-[0.8125rem] text-muted-foreground">
              <div>
                <InboxIcon class="mx-auto mb-3 size-12 text-faint" stroke-width={1.25} />
                {inbox.unread() ? `${inbox.unread()} unread notification${inbox.unread() === 1 ? '' : 's'}` : 'You’re all caught up'}
                <div class="mt-1 text-[0.75rem] text-faint">J / K to move · E to archive · U to mark unread</div>
              </div>
            </div>
          }>
            <div class="flex h-full min-h-0 flex-col">
              {/* The whole request, as its own page shows it: title, details, notes and the activity feed. */}
              <div class="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
                <div class="min-w-0 xl:flex-1 xl:overflow-y-auto">
                  <RequestHeader req={req()!} level={2} />
                  <div class="border-t border-border"><RequestDetails req={req()!} level={3} onEdit={(patch, what) => edit(req()!.id, patch, what)} /></div>
                  <div class="border-t border-border"><RequestNotes req={req()!} level={5} onSave={t => setNotes(req()!.id, t)} /></div>
                </div>
                <aside aria-label="Activity" aria-hidden={!activityOpen()} inert={!activityOpen()}
                  class={cx('shrink-0 overflow-hidden transition-[width] duration-200 ease-linear motion-reduce:transition-none max-xl:hidden', activityOpen() && 'max-xl:block xl:w-[20rem]', !activityOpen() && 'xl:w-0')}>
                  <div class="flex h-full min-h-0 flex-col border-border px-4 pb-4 max-xl:h-[36rem] max-xl:border-t xl:w-[20rem] xl:border-l">
                    <RequestActivity class="flex-1" req={req()!} comments={comments[req()!.id] ?? []} me={currentUser()}
                      onPost={(b, parent) => postComment(req()!.id, b, parent)} onEdit={(id, b) => editComment(req()!.id, id, b)} onDelete={id => deleteComment(req()!.id, id)} />
                  </div>
                </aside>
              </div>
            </div>
          </Show>
        </section>
      </div>
    </Page>
  )
}
