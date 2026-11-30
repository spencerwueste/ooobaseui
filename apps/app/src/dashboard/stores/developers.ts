// API keys, webhook endpoints and connections for the active organization. Like the inbox and the builder, these are
// kept per browser in localStorage (one record per organization) until there is an API service to hold them: nothing
// checks a key issued here, and no webhook is really delivered. As in Pixposa, a key's secret is never stored, only
// its prefix and last four characters, so the dialog that shows it is the one time it can be read.
import { createEffect, createRoot, on } from 'solid-js'
import { createStore, produce, reconcile } from 'solid-js/store'
import { account } from '../auth'

export type ApiKey = { id: string; name: string; workspaceId: string | null; prefix: string; last4: string; createdAt: string; createdBy: string; revokedAt?: string }
export const EVENTS = [
  { id: 'request.created', label: 'Request created' },
  { id: 'request.submitted', label: 'Request submitted' },
  { id: 'request.approved', label: 'Request approved' },
  { id: 'request.rejected', label: 'Request rejected' },
  { id: 'request.overdue', label: 'Request overdue' },
  { id: 'member.joined', label: 'Member joined' },
  { id: 'workflow.failed', label: 'Workflow run failed' },
] as const
export type EventId = (typeof EVENTS)[number]['id']
export type Delivery = { id: string; event: EventId; at: string; test: true }
export type Endpoint = { id: string; url: string; events: EventId[]; active: boolean; secretLast4: string; createdAt: string; deliveries: Delivery[] }
export type Connection = { app: string; account: string; method: 'oauth' | 'key'; keyLast4?: string; connectedAt: string; broken?: boolean }

type State = { keys: ApiKey[]; endpoints: Endpoint[]; connections: Connection[] }
const empty = (): State => ({ keys: [], endpoints: [], connections: [] })
const keyOf = (orgId: string | null) => `base.developers.${orgId ?? 'none'}`
const read = (orgId: string | null): State => {
  try { return { ...empty(), ...JSON.parse(localStorage.getItem(keyOf(orgId)) || '{}') } } catch { return empty() }
}

const random = (n: number) => {
  const A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return [...crypto.getRandomValues(new Uint8Array(n))].map(b => A[b % A.length]).join('')
}
const uid = () => random(10)
const now = () => new Date().toISOString()

export const developers = createRoot(() => {
  const [state, setState] = createStore<State>(empty())
  // One record per organization: switch organization and its own keys and endpoints come into view.
  createEffect(on(account.activeOrgId, id => setState(reconcile(read(id)))))
  const change = (fn: (s: State) => void) => { setState(produce(fn)); localStorage.setItem(keyOf(account.activeOrgId()), JSON.stringify(state)) }
  const who = () => account.session().data?.user.name || account.session().data?.user.email || ''

  return {
    state,
    /** Issues a key and returns its secret, the only time it exists outside the caller's hands. */
    issueKey(name: string, workspaceId: string | null) {
      const secret = `base_live_${random(32)}`
      const key: ApiKey = { id: uid(), name, workspaceId, prefix: secret.slice(0, 14), last4: secret.slice(-4), createdAt: now(), createdBy: who() }
      change(s => { s.keys.unshift(key) })
      return { ...key, secret }
    },
    revokeKey(id: string) { change(s => { const k = s.keys.find(x => x.id === id); if (k) k.revokedAt = now() }) },

    /** Adds an endpoint and returns its signing secret, shown once like a key. */
    addEndpoint(url: string, events: EventId[]) {
      const secret = `whsec_${random(28)}`
      const e: Endpoint = { id: uid(), url, events, active: true, secretLast4: secret.slice(-4), createdAt: now(), deliveries: [] }
      change(s => { s.endpoints.unshift(e) })
      return { ...e, secret }
    },
    setEndpointActive(id: string, active: boolean) { change(s => { const e = s.endpoints.find(x => x.id === id); if (e) e.active = active }) },
    removeEndpoint(id: string) { change(s => { s.endpoints = s.endpoints.filter(x => x.id !== id) }) },
    /** Records a test event against an endpoint. Nothing leaves the browser. */
    testEndpoint(id: string, event: EventId) {
      change(s => { const e = s.endpoints.find(x => x.id === id); if (e) e.deliveries = [{ id: uid(), event, at: now(), test: true as const }, ...e.deliveries].slice(0, 10) })
    },

    connect(c: Omit<Connection, 'connectedAt'>) { change(s => { s.connections = [...s.connections.filter(x => x.app !== c.app), { ...c, connectedAt: now() }] }) },
    disconnect(app: string) { change(s => { s.connections = s.connections.filter(x => x.app !== app) }) },
    connection: (app: string) => state.connections.find(c => c.app === app),
  }
})
