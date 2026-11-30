// What you want to be told about, and where: one switch per event for email and for the in-app inbox, plus the daily
// digest. Yours alone, kept per browser in localStorage until there is a service to send from (so nothing is emailed
// yet; the inbox itself still shows everything).
import { createRoot } from 'solid-js'
import { createStore } from 'solid-js/store'

export const NOTIFY_GROUPS = [
  { title: 'Requests', events: [
    { id: 'submitted', label: 'Submitted for approval', hint: 'A request is waiting on you or your team.' },
    { id: 'info', label: 'More information asked', hint: 'An approver has a question about your request.' },
    { id: 'approved', label: 'Approved', hint: 'A request you made or follow was approved.' },
    { id: 'rejected', label: 'Rejected', hint: 'A request you made or follow was rejected.' },
    { id: 'overdue', label: 'Overdue', hint: 'An open request passed its due date.' },
    { id: 'comment', label: 'Comments and mentions', hint: 'Somebody commented or mentioned you.' },
  ] },
  { title: 'Organization', events: [
    { id: 'joined', label: 'Somebody joined', hint: 'An invitation was accepted.' },
    { id: 'workflow', label: 'Workflow run failed', hint: 'A flow from the Builder stopped on an error.' },
    { id: 'billing', label: 'Billing', hint: 'Invoices, failed payments and plan changes.' },
  ] },
] as const
export type NotifyEvent = (typeof NOTIFY_GROUPS)[number]['events'][number]['id']
export type Channel = 'email' | 'inApp'
type Prefs = { events: Record<NotifyEvent, Record<Channel, boolean>>; digest: 'off' | 'daily' | 'weekly'; paused: boolean }

const ALL = NOTIFY_GROUPS.flatMap(g => g.events.map(e => e.id)) as NotifyEvent[]
/** In-app for everything; email only for what needs you or went wrong. */
const EMAIL_ON: NotifyEvent[] = ['submitted', 'info', 'rejected', 'overdue', 'workflow', 'billing']
const defaults = (): Prefs => ({
  events: Object.fromEntries(ALL.map(id => [id, { email: EMAIL_ON.includes(id), inApp: true }])) as Prefs['events'],
  digest: 'daily', paused: false,
})
const KEY = 'base.notifications'
const load = (): Prefs => {
  const d = defaults()
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Prefs>; return { ...d, ...s, events: { ...d.events, ...s.events } } } catch { return d }
}

export const notifications = createRoot(() => {
  const [prefs, setPrefs] = createStore<Prefs>(load())
  const save = () => localStorage.setItem(KEY, JSON.stringify(prefs))
  return {
    prefs,
    set(id: NotifyEvent, channel: Channel, on: boolean) { setPrefs('events', id, channel, on); save() },
    /** Turns one channel on or off for every event. */
    setAll(channel: Channel, on: boolean) { for (const id of ALL) setPrefs('events', id, channel, on); save() },
    allOn: (channel: Channel) => ALL.every(id => prefs.events[id][channel]),
    setDigest(v: Prefs['digest']) { setPrefs('digest', v); save() },
    setPaused(v: boolean) { setPrefs('paused', v); save() },
    reset() { setPrefs(defaults()); save() },
  }
})
