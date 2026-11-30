// The inbox: what happened to requests, as notifications to work through (after Linear's inbox). The notifications are
// derived from the requests store (each step in a request's history, and every open request past its due date); what
// you did with them (read, archived, snoozed) is kept per browser in localStorage. Swap `derive` for a real
// notifications feed when you have a backend.
import { createMemo, createRoot, createSignal } from 'solid-js'
import { TODAY, type Request } from '../../data/fake'
import { requests } from './requests'

export type NoticeKind = 'created' | 'submitted' | 'info' | 'approved' | 'rejected' | 'overdue' | 'comment' | 'update'
export type Notice = { id: string; requestId: string; kind: NoticeKind; who: string; what: string; at: string }

const kindOf = (what: string): NoticeKind => {
  const w = what.toLowerCase()
  if (w.startsWith('created')) return 'created'
  if (w.startsWith('submitted')) return 'submitted'
  if (w.startsWith('asked')) return 'info'
  if (w.startsWith('approved')) return 'approved'
  if (w.startsWith('rejected')) return 'rejected'
  return 'update'
}

/** Every history step after creation, plus an overdue reminder for each open request past its due date. */
function derive(list: Request[]): Notice[] {
  const out: Notice[] = []
  for (const r of list) {
    r.history.forEach((e, i) => {
      if (i === 0 && kindOf(e.what) === 'created') return
      out.push({ id: `${r.id}:h${i}`, requestId: r.id, kind: kindOf(e.what), who: e.who, what: e.what, at: e.at })
    })
    const open = r.status === 'submitted' || r.status === 'pending'
    if (open && r.dueAt < TODAY.toISOString()) out.push({ id: `${r.id}:due`, requestId: r.id, kind: 'overdue', who: 'Base', what: 'Overdue', at: r.dueAt })
  }
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40)
}

type State = { read: Record<string, true>; archived: Record<string, true>; snoozed: Record<string, string> }
const KEY = 'base.inbox'
const load = (): State => {
  try { return { read: {}, archived: {}, snoozed: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { read: {}, archived: {}, snoozed: {} } }
}

export const inbox = createRoot(() => {
  const [state, setState] = createSignal<State>(load())
  const save = (next: State) => { setState(next); localStorage.setItem(KEY, JSON.stringify(next)) }
  // Ticks once a minute so a snooze runs out without a reload.
  const [now, setNow] = createSignal(Date.now())
  setInterval(() => setNow(Date.now()), 60_000)

  const all = createMemo(() => derive(requests))
  /** What the inbox shows: not archived, and not snoozed into the future. */
  const visible = createMemo(() => {
    const s = state(), t = now()
    return all().filter(n => !s.archived[n.id] && !(s.snoozed[n.id] && new Date(s.snoozed[n.id]).getTime() > t))
  })
  const isRead = (id: string) => !!state().read[id]
  const unread = createMemo(() => visible().filter(n => !isRead(n.id)).length)

  const setRead = (id: string, v: boolean) => {
    const s = state(), read = { ...s.read }
    v ? (read[id] = true) : delete read[id]
    save({ ...s, read })
  }
  const markAllRead = () => save({ ...state(), read: { ...state().read, ...Object.fromEntries(visible().map(n => [n.id, true as const])) } })
  const archive = (id: string) => save({ ...state(), archived: { ...state().archived, [id]: true }, read: { ...state().read, [id]: true } })
  const archiveRead = () => save({ ...state(), archived: { ...state().archived, ...Object.fromEntries(visible().filter(n => isRead(n.id)).map(n => [n.id, true as const])) } })
  const snooze = (id: string, until: Date) => save({ ...state(), snoozed: { ...state().snoozed, [id]: until.toISOString() } })
  /** Puts everything back as it was: unread, unarchived, unsnoozed. */
  const reset = () => save({ read: {}, archived: {}, snoozed: {} })

  return { all, visible, unread, isRead, setRead, markAllRead, archive, archiveRead, snooze, reset }
})
