// The requests store: loaded once from the API, then edited in memory. Swap `load`, `update` and `create` for real
// calls when you have a backend (see docs/data).
import { createRoot, createSignal } from 'solid-js'
import { createStore, produce } from 'solid-js/store'
import type { Comment, Member, Request, Status } from '../../data/fake'
import { account } from '../auth'

type Stats = { stats: { open: number; overdue: number; approvalRate: number; medianDays: number }; weekly: { week: string; count: number }[]; members: Member[] }

/** Whoever is signed in, for the history lines and comments this store writes. */
export const currentUser = () => account.session().data?.user.name || account.session().data?.user.email || 'You'

export const { requests, stats, loaded, update, edit, setNotes, create, comments, postComment, editComment, deleteComment } = createRoot(() => {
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

  /** Changes a request's properties in place and records what was done in its history. */
  const edit = (id: string, patch: Partial<Pick<Request, 'status' | 'priority' | 'owner' | 'team' | 'amount' | 'customer' | 'createdAt' | 'dueAt'>>, what: string) =>
    setRequests(produce(list => {
      const r = list.find(x => x.id === id)
      if (!r) return
      Object.assign(r, patch)
      r.history.push({ at: new Date().toISOString(), who: currentUser(), what })
    }))

  const setNotes = (id: string, notes: string) =>
    setRequests(produce(list => {
      const r = list.find(x => x.id === id)
      if (!r) return
      r.notes = notes
      r.history.push({ at: new Date().toISOString(), who: currentUser(), what: 'Edited the notes' })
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

  // Comments, by request id. In memory only, like the edits above.
  const [comments, setComments] = createStore<Record<string, Comment[]>>({})
  let seq = 0
  const postComment = (requestId: string, body: string, parentId: string | null) =>
    setComments(requestId, list => [...(list ?? []), { id: `c${Date.now()}-${seq++}`, parentId, author: currentUser(), body, at: new Date().toISOString() }])
  const editComment = (requestId: string, id: string, body: string) =>
    setComments(requestId, c => c.id === id, { body, editedAt: new Date().toISOString() })
  /** Deleting a thread's first comment takes its replies with it: they answer nothing otherwise. */
  const deleteComment = (requestId: string, id: string) =>
    setComments(requestId, list => (list ?? []).filter(c => c.id !== id && c.parentId !== id))

  return { requests, stats, loaded, update, edit, setNotes, create, comments, postComment, editComment, deleteComment }
})
