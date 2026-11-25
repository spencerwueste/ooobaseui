// The requests store: loaded once from the API, then edited in memory. Swap `load`, `update` and `create` for real
// calls when you have a backend (see docs/data).
import { createRoot, createSignal } from 'solid-js'
import { createStore, produce } from 'solid-js/store'
import type { Member, Request, Status } from '../../data/fake'
import { account } from '../auth'

type Stats = { stats: { open: number; overdue: number; approvalRate: number; medianDays: number }; weekly: { week: string; count: number }[]; members: Member[] }

/** Whoever is signed in, for the history lines this store writes. */
const currentUser = () => account.session().data?.user.name || account.session().data?.user.email || 'You'

export const { requests, stats, loaded, update, create } = createRoot(() => {
  const [requests, setRequests] = createStore<Request[]>([])
  const [stats, setStats] = createSignal<Stats>()
  const [loaded, setLoaded] = createSignal(false)

  void Promise.all([
    fetch('/api/requests.json').then(r => r.json() as Promise<Request[]>),
    fetch('/api/stats.json').then(r => r.json() as Promise<Stats>),
  ]).then(([rs, st]) => { setRequests(rs); setStats(st); setLoaded(true) })

  const update = (id: string, status: Status, note: string) =>
    setRequests(produce(list => {
      const r = list.find(x => x.id === id)
      if (!r) return
      r.status = status
      r.history.push({ at: new Date().toISOString(), who: currentUser(), what: note })
    }))

  const create = (input: Pick<Request, 'title' | 'customer' | 'team' | 'amount' | 'priority' | 'notes'>) => {
    const next = Math.max(1000, ...requests.map(r => Number(r.id.slice(4)))) + 1
    const now = new Date()
    const r: Request = {
      ...input, id: `REQ-${next}`, owner: currentUser(), status: 'draft', createdAt: now.toISOString(),
      dueAt: new Date(now.getTime() + 14 * 86_400_000).toISOString(),
      history: [{ at: now.toISOString(), who: currentUser(), what: 'Created the request' }],
    }
    setRequests(list => [r, ...list])
    return r.id
  }

  return { requests, stats, loaded, update, create }
})
