// The workflow canvas: an endless dotted sheet, panned by dragging the empty canvas (or space, or the middle button),
// by wheel or two fingers, and zoomed with ⌘/Ctrl + wheel or the zoom control. Nodes lift on hover and drag anywhere;
// drag from a node's right-hand handle to another node to join them, or let go on empty sheet to add a node there.
// Click a line to cut it. The camera mechanics come from the provider portal's logic map.
import { For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import Plus from 'lucide-solid/icons/plus'
import Webhook from 'lucide-solid/icons/webhook'
import Clock from 'lucide-solid/icons/clock'
import Globe from 'lucide-solid/icons/globe'
import Mail from 'lucide-solid/icons/mail'
import GitFork from 'lucide-solid/icons/git-fork'
import Timer from 'lucide-solid/icons/timer'
import Flag from 'lucide-solid/icons/flag-triangle-right'
import X from 'lucide-solid/icons/x'
import { cx } from '@base/ui'
import { KINDS, KIND_ORDER, addNode, connect, flow, moveNode, removeEdge, removeNode, select, selected, type FlowNode, type NodeKind, type Tone } from './model'
import type { Camera } from './ZoomControl'

export const NODE_W = 220, NODE_H = 84
const DRAG_SLOP = 4
const MIN_ZOOM = 0.2, MAX_ZOOM = 2
const KEEP = 120

const ICON: Record<NodeKind, typeof Plus> = { webhook: Webhook, schedule: Clock, http: Globe, email: Mail, condition: GitFork, wait: Timer, end: Flag }
const BORDER: Record<Tone, string> = { success: 'border-success/40', info: 'border-info/40', warning: 'border-warning/40', primary: 'border-primary/30', destructive: 'border-destructive/40', ring: 'border-ring/40' }
const BOX: Record<Tone, string> = {
  success: 'border-success/40 bg-success/10 text-success', info: 'border-info/40 bg-info/10 text-info', warning: 'border-warning/40 bg-warning/10 text-warning',
  primary: 'border-primary/30 bg-primary/10 text-primary', destructive: 'border-destructive/40 bg-destructive/10 text-destructive', ring: 'border-ring/40 bg-ring/10 text-ring',
}
const isTrigger = (k: NodeKind) => k === 'webhook' || k === 'schedule'

type Pt = { x: number; y: number }
type Menu = { sx: number; sy: number; x: number; y: number; from?: string }

export function Canvas(props: { onCamera?: (c: Camera) => void }) {
  let viewport!: HTMLDivElement
  const [zoom, setZoom] = createSignal(1)
  const [pan, setPanRaw] = createSignal<Pt>({ x: 0, y: 0 })
  const [fitted, setFitted] = createSignal(false)
  const [menu, setMenu] = createSignal<Menu | null>(null)

  const bounds = () => {
    const ns = flow.nodes
    if (!ns.length) return null
    return { x0: Math.min(...ns.map(n => n.x)), y0: Math.min(...ns.map(n => n.y)), x1: Math.max(...ns.map(n => n.x + NODE_W)), y1: Math.max(...ns.map(n => n.y + NODE_H)) }
  }
  /** Every camera move goes through here, so panning stops before the flow leaves the view. */
  const setPan = (v: Pt | ((p: Pt) => Pt)) => {
    const next = typeof v === 'function' ? v(pan()) : v, b = bounds()
    if (!viewport || !b) return setPanRaw(next)
    const z = zoom(), W = viewport.clientWidth, H = viewport.clientHeight
    const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
    const kx = Math.min(KEEP, (b.x1 - b.x0) * z), ky = Math.min(KEEP, (b.y1 - b.y0) * z)
    setPanRaw({ x: clamp(next.x, kx - b.x1 * z, W - kx - b.x0 * z), y: clamp(next.y, ky - b.y1 * z, H - ky - b.y0 * z) })
  }
  const grid = () => 16 * zoom() * (zoom() < 0.5 ? 2 : 1)
  /** Viewport px → canvas point. */
  const toCanvas = (cx: number, cy: number): Pt => { const r = viewport.getBoundingClientRect(); return { x: (cx - r.left - pan().x) / zoom(), y: (cy - r.top - pan().y) / zoom() } }

  const zoomTo = (z: number, cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)), k = next / zoom(), p = pan()
    setFitted(false); setZoom(next)
    setPan({ x: cx - (cx - p.x) * k, y: cy - (cy - p.y) * k })
  }
  const fit = () => {
    const b = bounds()
    if (!b || !viewport) return
    const m = 64, w = b.x1 - b.x0, h = b.y1 - b.y0
    const z = Math.min(1, Math.max(MIN_ZOOM, Math.min((viewport.clientWidth - m * 2) / w, (viewport.clientHeight - m * 2) / h)))
    setZoom(z); setFitted(true)
    setPanRaw({ x: (viewport.clientWidth - w * z) / 2 - b.x0 * z, y: (viewport.clientHeight - h * z) / 2 - b.y0 * z })
  }
  const step = (d: 1 | -1) => zoomTo(zoom() * (d > 0 ? 1.2 : 1 / 1.2))
  props.onCamera?.({ zoom, fitted, min: MIN_ZOOM, max: MAX_ZOOM, step, fit, actual: () => zoomTo(1) })

  // Panning.
  const [panning, setPanning] = createSignal<{ sx: number; sy: number; px: number; py: number } | null>(null)
  const [space, setSpace] = createSignal(false)
  const onCanvasDown = (e: PointerEvent) => {
    const onThing = (e.target as HTMLElement).closest('[data-node], [data-menu], button, a, input, select, textarea')
    if ((onThing && !space() && e.button !== 1) || (e.button !== 0 && e.button !== 1)) return
    e.preventDefault()
    setMenu(null); select(null)
    setPanning({ sx: e.clientX, sy: e.clientY, px: pan().x, py: pan().y })
    try { viewport.setPointerCapture(e.pointerId) } catch { /* the pointer is gone; the pan still follows moves */ }
  }
  const onCanvasMove = (e: PointerEvent) => {
    const p = panning(); if (p) setPan({ x: p.px + e.clientX - p.sx, y: p.py + e.clientY - p.sy })
    const l = link(); if (l) setLink({ ...l, to: toCanvas(e.clientX, e.clientY) })
  }
  const onCanvasUp = (e: PointerEvent) => {
    setPanning(null)
    const l = link()
    if (!l) return
    setLink(null)
    const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-node]')
    if (hit?.dataset.node) { connect(l.from, hit.dataset.node); return }
    const r = viewport.getBoundingClientRect(), c = toCanvas(e.clientX, e.clientY)
    setMenu({ sx: e.clientX - r.left, sy: e.clientY - r.top, x: c.x, y: c.y - NODE_H / 2, from: l.from })
  }

  onMount(() => {
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-menu]')) return
      e.preventDefault()
      const r = viewport.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) zoomTo(zoom() * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top)
      else setPan(p => ({ x: p.x - (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX), y: p.y - (e.shiftKey && !e.deltaX ? 0 : e.deltaY) }))
    }
    const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !typing(e) && viewport.matches(':hover')) { e.preventDefault(); setSpace(true); return }
      if (e.key === 'Escape') setMenu(null)
      if ((e.key === 'Delete' || e.key === 'Backspace') && !typing(e) && selected()) { e.preventDefault(); removeNode(selected()!) }
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); step(1) }
        else if (e.key === '-') { e.preventDefault(); step(-1) }
        else if (e.key === '0') { e.preventDefault(); fit() }
      }
    }
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') setSpace(false) }
    viewport.addEventListener('wheel', wheel, { passive: false })
    addEventListener('keydown', down); addEventListener('keyup', up)
    onCleanup(() => { viewport.removeEventListener('wheel', wheel); removeEventListener('keydown', down); removeEventListener('keyup', up) })
    // Frame the flow once the canvas has a size (and the saved flow is in), not before.
    const ro = new ResizeObserver(() => {
      if (viewport.clientWidth > 0 && viewport.clientHeight > 0 && flow.nodes.length) { fit(); ro.disconnect() }
    })
    ro.observe(viewport)
    onCleanup(() => ro.disconnect())
  })

  // Dragging nodes: a press becomes a drag past the slop; the click after a drag is swallowed.
  const [drag, setDrag] = createSignal<{ id: string; sx: number; sy: number; ox: number; oy: number; live: boolean } | null>(null)
  let swallow = false
  const dragging = (id: string) => drag()?.id === id && drag()!.live
  const onNodeDown = (e: PointerEvent, n: FlowNode) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-handle]')) return
    setDrag({ id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, live: false })
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onNodeMove = (e: PointerEvent) => {
    const d = drag(); if (!d) return
    const dx = (e.clientX - d.sx) / zoom(), dy = (e.clientY - d.sy) / zoom()
    if (!d.live && Math.hypot(dx, dy) < DRAG_SLOP) return
    if (!d.live) setDrag({ ...d, live: true })
    moveNode(d.id, Math.max(0, d.ox + dx), Math.max(0, d.oy + dy))
  }
  const onNodeUp = () => { if (drag()?.live) swallow = true; setDrag(null) }

  // Joining: drag from an output handle.
  const [link, setLink] = createSignal<{ from: string; to: Pt } | null>(null)
  const startLink = (e: PointerEvent, n: FlowNode) => {
    if (e.button !== 0) return
    e.stopPropagation(); e.preventDefault()
    setMenu(null); select(n.id)
    setLink({ from: n.id, to: toCanvas(e.clientX, e.clientY) })
    try { viewport.setPointerCapture(e.pointerId) } catch { /* ignore */ }
  }

  const nodeAt = createMemo(() => new Map(flow.nodes.map(n => [n.id, n])))
  const curve = (a: Pt, b: Pt) => { const dx = Math.max(40, Math.abs(b.x - a.x) / 2); return `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}` }
  const out = (n: FlowNode): Pt => ({ x: n.x + NODE_W, y: n.y + NODE_H / 2 })
  const inn = (n: FlowNode): Pt => ({ x: n.x, y: n.y + NODE_H / 2 })

  const width = () => Math.max(1200, ...flow.nodes.map(n => n.x + NODE_W + 200))
  const height = () => Math.max(700, ...flow.nodes.map(n => n.y + NODE_H + 200))

  const pickKind = (k: NodeKind) => {
    const m = menu(); if (!m) return
    addNode(k, m.x, m.y, m.from)
    setMenu(null)
  }

  return (
    <div class="relative h-full overflow-hidden bg-subtle">
      <div ref={viewport} role="region" aria-label="Workflow canvas: drag to pan, ctrl or ⌘ and scroll to zoom" tabindex="0"
        onPointerDown={onCanvasDown} onPointerMove={onCanvasMove} onPointerUp={onCanvasUp} onPointerCancel={onCanvasUp}
        style={{ 'background-size': `${grid()}px ${grid()}px`, 'background-position': `${pan().x}px ${pan().y}px`, cursor: panning() ? 'grabbing' : space() ? 'grab' : link() ? 'crosshair' : undefined }}
        class="relative h-full touch-none overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] focus-visible:outline-2 focus-visible:outline-ring">
        <div class="absolute left-0 top-0" classList={{ 'pointer-events-none': space() }}>
          <div class="relative origin-top-left will-change-transform" style={{ width: `${width()}px`, height: `${height()}px`, transform: `translate(${pan().x}px, ${pan().y}px) scale(${zoom()})` }}>
            <svg class="absolute inset-0 overflow-visible" width={width()} height={height()} style={{ 'pointer-events': 'none' }}>
              <For each={flow.edges}>{e => {
                const g = createMemo(() => { const a = nodeAt().get(e.from), b = nodeAt().get(e.to); return a && b ? { d: curve(out(a), inn(b)), mx: (out(a).x + inn(b).x) / 2, my: (out(a).y + inn(b).y) / 2 } : null })
                return (
                  <Show when={g()}>{p => (
                    <g>
                      <path d={p().d} fill="none" stroke-width="2" stroke-dasharray="8,6" stroke-linecap="round" style={{ stroke: 'var(--foreground)', opacity: 0.35 }} />
                      {/* A wide invisible line makes the thin one easy to hit. */}
                      <path d={p().d} fill="none" stroke="transparent" stroke-width="16" class="cursor-pointer" style={{ 'pointer-events': 'stroke' }}
                        onClick={() => removeEdge(e.id)}><title>Click to cut this line</title></path>
                    </g>
                  )}</Show>
                )
              }}</For>
              <Show when={link()}>{l => {
                const a = () => nodeAt().get(l().from)
                return <Show when={a()}>{n => <path d={curve(out(n()), l().to)} fill="none" stroke-width="2" stroke-linecap="round" style={{ stroke: 'var(--ring)' }} />}</Show>
              }}</Show>
            </svg>

            <For each={flow.edges.filter(e => e.label)}>{e => {
              const pos = createMemo(() => { const a = nodeAt().get(e.from), b = nodeAt().get(e.to); return a && b ? { x: (out(a).x + inn(b).x) / 2, y: (out(a).y + inn(b).y) / 2 } : null })
              return (
                <Show when={pos()}>{p => (
                  <span class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-ring/40 bg-card px-1.5 py-px text-[0.6875rem] text-ring"
                    style={{ left: `${p().x}px`, top: `${p().y}px` }}>{e.label}</span>
                )}</Show>
              )
            }}</For>

            <For each={flow.nodes}>{n => {
              const k = () => KINDS[n.kind]
              const Icon = () => { const I = ICON[n.kind]; return <I class="size-4" /> }
              return (
                <div data-node={n.id} role="button" tabindex="0" aria-label={`${k().label}: ${n.title}`} aria-pressed={selected() === n.id}
                  onPointerDown={e => onNodeDown(e, n)} onPointerMove={onNodeMove} onPointerUp={onNodeUp} onPointerCancel={onNodeUp}
                  onClick={() => { if (swallow) { swallow = false; return } select(n.id) }}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n.id) } }}
                  class="wf-node group/node absolute cursor-grab touch-none select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  style={{ left: `${n.x}px`, top: `${n.y}px`, width: `${NODE_W}px`, height: `${NODE_H}px` }}>
                  <div class={cx('relative flex h-full w-full items-center gap-3 overflow-hidden rounded-xl border bg-card/90 p-3 backdrop-blur transition-shadow duration-200 hover:shadow-lg',
                    BORDER[k().tone], selected() === n.id && 'ring-2 ring-ring/50', dragging(n.id) && 'shadow-xl ring-2 ring-primary/50', isTrigger(n.kind) && 'rounded-l-[2rem]')}>
                    <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-foreground/[0.04] via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover/node:opacity-100" />
                    <div class={cx('relative flex size-10 shrink-0 items-center justify-center rounded-lg border backdrop-blur', BOX[k().tone])} aria-hidden="true"><Icon /></div>
                    <div class="relative min-w-0 flex-1">
                      <span class="mb-0.5 inline-block rounded-full border border-border bg-card/80 px-1.5 text-[9px] uppercase leading-[1.5] tracking-[0.15em] text-muted-foreground">{k().label}</span>
                      <h3 class="m-0 truncate text-xs font-semibold tracking-tight text-foreground">{n.title || 'Untitled'}</h3>
                      <p class="m-0 truncate text-[10px] text-muted-foreground">{n.note}</p>
                    </div>
                  </div>
                  {/* The input dot (left) and the output handle (right, drag to join). */}
                  <Show when={!isTrigger(n.kind)}><span aria-hidden="true" class="absolute -left-1.5 top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-foreground/50 bg-card" /></Show>
                  <Show when={n.kind !== 'end' && !dragging(n.id)}>
                    <button type="button" data-handle aria-label={`Join ${n.title} to another step: drag to a node`} title="Drag to another node to join them"
                      onPointerDown={e => startLink(e, n)}
                      class="absolute -right-2 top-1/2 grid size-4 -translate-y-1/2 cursor-crosshair place-items-center rounded-full border-2 border-foreground/60 bg-card transition-transform hover:scale-125 hover:border-primary focus-visible:outline-2 focus-visible:outline-ring" />
                  </Show>
                </div>
              )
            }}</For>
          </div>
        </div>

        {/* The menu a dropped line opens: pick what to add there. */}
        <Show when={menu()}>{m => (
          <div data-menu role="menu" aria-label="Add a step" class="wf-pop absolute z-30 w-60 origin-top-left rounded-lg border border-border bg-card p-1 shadow-lg" style={{ left: `${m().sx}px`, top: `${m().sy}px` }}>
            <div class="flex items-center justify-between px-2 pb-1 pt-1.5"><span class="text-[10px] uppercase tracking-[0.15em] text-faint">Add a step</span>
              <button type="button" aria-label="Close" class="grid size-5 place-items-center rounded text-muted-foreground hover:text-foreground" onClick={() => setMenu(null)}><X class="size-3" /></button></div>
            <For each={KIND_ORDER.filter(k => m().from || true).filter(k => !(m().from && isTrigger(k)))}>{k => (
              <button type="button" role="menuitem" onClick={() => pickKind(k)} class="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-subtle focus-visible:outline-2 focus-visible:outline-ring">
                <span class={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded border', BOX[KINDS[k].tone])}>{(() => { const I = ICON[k]; return <I class="size-3" /> })()}</span>
                <span><span class="block text-xs font-medium">{KINDS[k].label}</span><span class="block text-[10px] text-muted-foreground">{KINDS[k].hint}</span></span>
              </button>
            )}</For>
          </div>
        )}</Show>
      </div>

      <Show when={!flow.nodes.length}>
        <div class="pointer-events-none absolute inset-0 grid place-items-center">
          <div class="pointer-events-auto rounded-xl border border-border bg-card p-4 text-center shadow-sm">
            <p class="m-0 text-sm">Nothing here yet.</p>
            <p class="mb-3 mt-1 text-xs text-muted-foreground">Start with a trigger.</p>
            <button type="button" class="rounded-lg bg-foreground px-3 py-1.5 text-xs text-card" onClick={() => addNode('webhook', 80, 160)}>Add a webhook trigger</button>
          </div>
        </div>
      </Show>

      {/* Add a step anywhere: opens the same menu, at the middle of the view. */}
      <div class="absolute right-2 top-2 z-20 flex flex-col gap-0.5 rounded-lg border border-border bg-card p-0.5 shadow-sm">
        <button type="button" aria-label="Add a step" title="Add a step" class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          onClick={() => { const c = toCanvas(viewport.getBoundingClientRect().left + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientHeight / 2); setMenu({ sx: viewport.clientWidth - 252, sy: 8, x: c.x - NODE_W / 2, y: c.y - NODE_H / 2 }) }}>
          <Plus class="size-4" />
        </button>
      </div>
    </div>
  )
}
