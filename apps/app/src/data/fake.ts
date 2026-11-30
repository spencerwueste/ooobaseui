// Fake data for the demo dashboard. Seeded, so every build and reload shows the same records. Shared by the API
// endpoints (src/pages/api) and the static route list (src/pages/app/[...path].astro). Replace with your backend.

export type Status = 'draft' | 'submitted' | 'pending' | 'approved' | 'rejected'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'
export type Event = { at: string; who: string; what: string }
/** A note someone left on a request. `parentId` makes it a reply; threads are one level deep. */
export type Comment = { id: string; parentId: string | null; author: string; body: string; at: string; editedAt?: string }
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
// What each kind of request's requester wrote, in markdown (headings, lists, tasks, quotes, code, links), so the
// notes show off the renderer. Picked by the request's title, so adding notes never shifts the seeded data.
const NOTES: Record<string, string> = {
  'Vendor onboarding': `## Why this vendor
They came in **18% under** the next quote and can start shipping in two weeks.

- [x] Signed NDA on file
- [x] W-9 received
- [ ] Security questionnaire (sent Monday)
- [ ] Bank details verified by Finance

> Their SOC 2 report is due at the end of the month. We can onboard now and *re-review* when it lands.`,
  'Contract renewal': `Renewing for another **24 months**. Pricing changes:

- Seats: 40 → **55**
1. Seat price stays at $32
2. Support moves to the *premium* tier
3. Auto-renew clause removed ~~(was 60 days notice)~~

Redlines are in [the shared folder](https://example.com/contracts/renewal).`,
  'Budget increase': `### Ask
An extra **$12,000** for Q1 to cover the second pilot site.

### Breakdown
- Hardware: $7,400
- Installation: $2,600
- Contingency: $2,000

The first site came in on budget, so I'd like to keep the same plan. Happy to walk through it on a call.`,
  'Software purchase': `We need \`Figma Organization\` for the design team. Currently on **Professional**, which is missing:

- Shared libraries across teams
- SSO through our identity provider
- Branching for the design system

> Annual billing saves about 15%. Ideally before the 1st, when our current plan renews.`,
  'Access request': `Requesting **read-only** access to the production analytics warehouse for the quarterly review.

\`\`\`
role: analytics_reader
schemas: finance, ops
expires: 2026-12-31
\`\`\`

- [ ] Manager approval
- [ ] Data protection sign-off`,
  'Travel approval': `## Trip
Customer visit and on-site workshop, **3 nights**.

- Flights: economy, booked 3 weeks out
- Hotel: the partner rate near their office
- Per diem as per policy

The visit unblocks the expansion we discussed. *Agenda attached once they confirm the date.*`,
  'Equipment order': `Replacing the two laptops that failed this month.

1. 14" model, 32 GB, for the new analyst
2. Same spec as a loaner for the field team

**Note:** the old units go back to IT for wiping before disposal.`,
  'Policy exception': `### What
A one-off exception to the **30-day payment terms** for this customer: 45 days.

### Why
- Their finance team moved to a monthly cycle
- They've paid on time for **3 years**
- Revenue at stake this year: about $90k

> I'll set a reminder to revisit this in six months.`,
  'Data export': `Full export of the customer's records for their migration.

- [x] Customer request in writing
- [ ] Fields confirmed (no internal notes)
- [ ] Delivered over the secure share, link expires in **7 days**

Format: \`CSV\`, one file per table.`,
  'New hire setup': `Starting **Monday the 1st**. Needs:

- Laptop and second monitor
- Accounts: email, chat, HR system, *the ticket tracker*
- Building badge for floor 3

Buddy is already assigned. ~~Desk on floor 2~~ Desk next to the team on floor 3.`,
}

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
  const title = pick(KINDS)
  return {
    id: `REQ-${1001 + i}`,
    title,
    customer: pick(CUSTOMERS),
    team: pick(TEAMS),
    owner,
    amount: Math.round((r() * 48_000 + 500) / 50) * 50,
    priority,
    status,
    createdAt: created.toISOString(),
    dueAt: due.toISOString(),
    notes: NOTES[title] ?? '',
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
