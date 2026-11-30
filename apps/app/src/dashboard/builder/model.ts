// The builder's workflow: nodes on a sheet, joined by edges. Kept free of UI. It is saved in this browser, so a
// workflow survives a reload (a server-side save belongs to the auth service once workflows have owners).
import { createSignal } from 'solid-js'
import { createStore, produce } from 'solid-js/store'

export type Tone = 'success' | 'info' | 'warning' | 'primary' | 'destructive' | 'ring'
export type NodeKind = 'webhook' | 'schedule' | 'http' | 'email' | 'condition' | 'wait' | 'end'

export interface FlowNode { id: string; kind: NodeKind; x: number; y: number; title: string; note: string }
export interface FlowEdge { id: string; from: string; to: string; label?: string }
export interface Flow { nodes: FlowNode[]; edges: FlowEdge[] }

export interface KindInfo { label: string; group: 'Trigger' | 'Action' | 'Logic' | 'Finish'; tone: Tone; hint: string; title: string; note: string }
export const KINDS: Record<NodeKind, KindInfo> = {
  webhook: { label: 'Webhook', group: 'Trigger', tone: 'info', hint: 'Starts when another service calls a URL', title: 'On webhook call', note: 'POST /hooks/start' },
  schedule: { label: 'Schedule', group: 'Trigger', tone: 'info', hint: 'Starts on a timetable', title: 'Every morning', note: 'Weekdays at 08:00' },
  http: { label: 'HTTP request', group: 'Action', tone: 'primary', hint: 'Call an API and keep the reply', title: 'Call an API', note: 'GET https://api.example.com' },
  email: { label: 'Send email', group: 'Action', tone: 'success', hint: 'Email a person or a team', title: 'Send an email', note: 'To the requester' },
  condition: { label: 'If', group: 'Logic', tone: 'warning', hint: 'Go one way or the other', title: 'Is it approved?', note: 'Yes continues, No stops' },
  wait: { label: 'Wait', group: 'Logic', tone: 'ring', hint: 'Pause for a while', title: 'Wait a day', note: '24 hours' },
  end: { label: 'End', group: 'Finish', tone: 'destructive', hint: 'Finish the run', title: 'Done', note: '' },
}
export const KIND_ORDER = Object.keys(KINDS) as NodeKind[]

const KEY = 'base.builder.v1'
let n = 0
export const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`

const sample = (): Flow => ({
  nodes: [
    { id: 'a', kind: 'webhook', x: 40, y: 160, title: KINDS.webhook.title, note: KINDS.webhook.note },
    { id: 'b', kind: 'http', x: 330, y: 160, title: 'Look up the request', note: 'GET /api/requests/{id}' },
    { id: 'c', kind: 'condition', x: 620, y: 160, title: 'Is it over $5,000?', note: 'Yes goes to a manager' },
    { id: 'd', kind: 'email', x: 910, y: 40, title: 'Ask a manager', note: 'To the team lead' },
    { id: 'e', kind: 'end', x: 910, y: 290, title: 'Approve automatically', note: '' },
    { id: 'f', kind: 'end', x: 1200, y: 40, title: 'Wait for the manager', note: '' },
  ],
  edges: [
    { id: 'df', from: 'd', to: 'f' },
    { id: 'ab', from: 'a', to: 'b' }, { id: 'bc', from: 'b', to: 'c' },
    { id: 'cd', from: 'c', to: 'd', label: 'Yes' }, { id: 'ce', from: 'c', to: 'e', label: 'No' },
  ],
})

function load(): Flow {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)
    const f = raw ? JSON.parse(raw) as Flow : null
    if (f && Array.isArray(f.nodes) && Array.isArray(f.edges)) return f
  } catch { /* a bad save is replaced by the sample */ }
  return sample()
}

export const [flow, setFlow] = createStore<Flow>({ nodes: [], edges: [] })
export const [selected, select] = createSignal<string | null>(null)
export const [dirty, setDirty] = createSignal(false)

export function init() { setFlow(load()); setDirty(false) }
export function save() { localStorage.setItem(KEY, JSON.stringify(flow)); setDirty(false) }
export function reset() { setFlow(sample()); select(null); setDirty(true) }

const touch = () => setDirty(true)
export function addNode(kind: NodeKind, x: number, y: number, from?: string): string {
  const id = uid(), k = KINDS[kind]
  setFlow(produce(f => {
    f.nodes.push({ id, kind, x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)), title: k.title, note: k.note })
    if (from && kind !== 'webhook' && kind !== 'schedule') f.edges.push({ id: uid(), from, to: id })
  }))
  touch(); select(id)
  return id
}
export function moveNode(id: string, x: number, y: number) { setFlow('nodes', nd => nd.id === id, { x: Math.round(x), y: Math.round(y) }); touch() }
export function patchNode(id: string, p: Partial<Pick<FlowNode, 'title' | 'note'>>) { setFlow('nodes', nd => nd.id === id, p); touch() }
export function removeNode(id: string) {
  setFlow(produce(f => { f.nodes = f.nodes.filter(x => x.id !== id); f.edges = f.edges.filter(e => e.from !== id && e.to !== id) }))
  if (selected() === id) select(null)
  touch()
}
/** A line from one node to another: never to itself, never twice, never into a trigger. */
export function connect(from: string, to: string) {
  const target = flow.nodes.find(x => x.id === to)
  if (from === to || !target || target.kind === 'webhook' || target.kind === 'schedule') return
  if (flow.edges.some(e => e.from === from && e.to === to)) return
  setFlow('edges', es => [...es, { id: uid(), from, to }]); touch()
}
export function removeEdge(id: string) { setFlow('edges', es => es.filter(e => e.id !== id)); touch() }
export function labelEdge(id: string, label: string) { setFlow('edges', e => e.id === id, { label: label || undefined }); touch() }

/** Problems to fix before the flow can run. */
export function checks(): string[] {
  const out: string[] = []
  if (!flow.nodes.some(x => x.kind === 'webhook' || x.kind === 'schedule')) out.push('Add a trigger: something has to start the flow.')
  for (const x of flow.nodes) {
    const isTrigger = x.kind === 'webhook' || x.kind === 'schedule'
    if (!isTrigger && !flow.edges.some(e => e.to === x.id)) out.push(`“${x.title}” has nothing leading into it.`)
    if (x.kind !== 'end' && !flow.edges.some(e => e.from === x.id)) out.push(`“${x.title}” leads nowhere.`)
  }
  return out
}
