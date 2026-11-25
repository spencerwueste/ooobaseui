// Fake data for the demo dashboard. Seeded, so every build and reload shows the same records. Shared by the API
// endpoints (src/pages/api) and the static route list (src/pages/app/[...path].astro). Replace with your backend.

export type Status = 'draft' | 'submitted' | 'pending' | 'approved' | 'rejected'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'
export type Event = { at: string; who: string; what: string }
export type Request = {
  id: string
  title: string
  customer: string
  team: string
  owner: string
  amount: number
  priority: Priority
  status: Status
  createdAt: string
  dueAt: string
  notes: string
  history: Event[]
}
export type Member = { name: string; email: string; role: 'Owner' | 'Admin' | 'Reviewer' | 'Viewer'; team: string }

export const STATUS_LABEL: Record<Status, string> = { draft: 'Draft', submitted: 'Submitted', pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }
export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' }

/** "Today" for the demo, fixed so dates and due times never drift between builds. */
export const TODAY = new Date('2026-11-25T09:00:00Z')

// mulberry32: a tiny seeded PRNG.
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(42)
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const daysFrom = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000)

const CUSTOMERS = ['Northwind Co.', 'Globex', 'Initech', 'Umbrella Labs', 'Hooli', 'Stark Supply', 'Wayne Freight', 'Acme Parts', 'Soylent Foods', 'Vandelay Imports', 'Cyberdyne', 'Tyrell Works']
const TEAMS = ['Operations', 'Finance', 'Legal', 'IT', 'People']
const KINDS = ['Vendor onboarding', 'Contract renewal', 'Budget increase', 'Software purchase', 'Access request', 'Travel approval', 'Equipment order', 'Policy exception', 'Data export', 'New hire setup']
export const MEMBERS: Member[] = [
  { name: 'Avery Chen', email: 'avery@example.com', role: 'Owner', team: 'Operations' },
  { name: 'Jordan Patel', email: 'jordan@example.com', role: 'Admin', team: 'Finance' },
  { name: 'Sam Rivera', email: 'sam@example.com', role: 'Reviewer', team: 'Legal' },
  { name: 'Morgan Lee', email: 'morgan@example.com', role: 'Reviewer', team: 'IT' },
  { name: 'Riley Brooks', email: 'riley@example.com', role: 'Reviewer', team: 'People' },
  { name: 'Casey Kim', email: 'casey@example.com', role: 'Viewer', team: 'Operations' },
]
const STATUSES: Status[] = ['draft', 'submitted', 'pending', 'pending', 'approved', 'approved', 'approved', 'rejected']
const PRIORITIES: Priority[] = ['low', 'normal', 'normal', 'normal', 'high', 'urgent']

export const REQUESTS: Request[] = Array.from({ length: 42 }, (_, i) => {
  const status = pick(STATUSES)
  // Open requests are recent (so only a few are overdue); decided ones spread over the last 80 days.
  const open = status === 'submitted' || status === 'pending' || status === 'draft'
  const created = daysFrom(TODAY, -(open ? Math.floor(r() * 12) : Math.floor(r() * 80)) - 1)
  const priority = pick(PRIORITIES)
  const owner = pick(MEMBERS).name
  const due = daysFrom(created, priority === 'urgent' ? 3 : priority === 'high' ? 7 : 14)
  const history: Event[] = [{ at: created.toISOString(), who: owner, what: 'Created the request' }]
  if (status !== 'draft') history.push({ at: daysFrom(created, 0.2).toISOString(), who: owner, what: 'Submitted for review' })
  if (status === 'pending') history.push({ at: daysFrom(created, 1).toISOString(), who: 'Sam Rivera', what: 'Asked for more information' })
  if (status === 'approved' || status === 'rejected') history.push({ at: daysFrom(created, 2).toISOString(), who: 'Jordan Patel', what: status === 'approved' ? 'Approved' : 'Rejected: outside policy' })
  return {
    id: `REQ-${1001 + i}`,
    title: pick(KINDS),
    customer: pick(CUSTOMERS),
    team: pick(TEAMS),
    owner,
    amount: Math.round((r() * 48_000 + 500) / 50) * 50,
    priority,
    status,
    createdAt: created.toISOString(),
    dueAt: due.toISOString(),
    notes: 'Example notes for this request. Replace the fake data in src/data/fake.ts with your own source.',
    history,
  }
}).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

/** Requests created per week for the last 12 weeks, oldest first. */
export const WEEKLY = Array.from({ length: 12 }, (_, w) => {
  const end = daysFrom(TODAY, -7 * (11 - w)), start = daysFrom(end, -7)
  const count = REQUESTS.filter(q => q.createdAt >= start.toISOString() && q.createdAt < end.toISOString()).length
  return { week: start.toISOString().slice(0, 10), count }
})

export const STATS = (() => {
  const open = REQUESTS.filter(q => q.status === 'submitted' || q.status === 'pending')
  const overdue = open.filter(q => q.dueAt < TODAY.toISOString())
  const decided = REQUESTS.filter(q => q.status === 'approved' || q.status === 'rejected')
  return {
    open: open.length,
    overdue: overdue.length,
    approvalRate: decided.length ? Math.round((REQUESTS.filter(q => q.status === 'approved').length / decided.length) * 100) : 0,
    medianDays: 2.4,
  }
})()
