// A single-series column chart. Specs: columns ≤ 24px with a 4px rounded top and a square base, a 2px surface gap
// between neighbours, hairline solid gridlines, only the peak labelled, a hover tooltip per column, and a table view so
// the values never depend on reading the picture. Colour #5560c4 passes the palette validator on the card surface
// (the brand indigo #2f3572 is too dark for a mark).
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Segmented } from '@base/ui'

// The theme's first chart colour when it has brand charts (stores/theme.ts sets --chart-1), else the accent's mark.
const BAR = 'var(--chart-1, var(--mark))'

export function BarChart(props: { title: string; data: { label: string; value: number }[]; unit: string; ask?: string }) {
  const [view, setView] = createSignal<'chart' | 'table'>('chart')
  const [hover, setHover] = createSignal<number>()
  const W = 640, H = 220, PAD = { t: 22, r: 8, b: 26, l: 30 }
  const max = createMemo(() => Math.max(1, ...props.data.map(d => d.value)))
  const top = createMemo(() => { const m = max(); const step = m <= 5 ? 1 : m <= 10 ? 2 : 5; return Math.ceil(m / step) * step })
  const ticks = createMemo(() => { const t = top(); const step = t <= 5 ? 1 : t <= 10 ? 2 : 5; return Array.from({ length: t / step + 1 }, (_, i) => i * step) })
  const band = () => (W - PAD.l - PAD.r) / props.data.length
  const barW = () => Math.min(24, band() - 2)
  const x = (i: number) => PAD.l + i * band() + (band() - barW()) / 2
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / top())
  const peak = createMemo(() => props.data.reduce((b, d, i) => (d.value > props.data[b].value ? i : b), 0))
  // A column with a rounded top and a square base.
  const path = (i: number, v: number) => {
    const x0 = x(i), w = barW(), y0 = y(v), yb = y(0), r = Math.min(4, w / 2, yb - y0)
    if (v <= 0) return ''
    return `M${x0},${yb} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + w - r} Q${x0 + w},${y0} ${x0 + w},${y0 + r} V${yb} Z`
  }

  return (
    <figure data-ask={props.ask} class="m-0">
      <figcaption class="mb-3 flex items-center justify-between gap-3">
        <span class="font-serif text-[1.0625rem]">{props.title}</span>
        <Segmented label="View as" value={view()} onChange={setView} options={[{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Table' }]} />
      </figcaption>
      <Show when={view() === 'chart'} fallback={
        <table class="w-full border-collapse text-left text-[0.8125rem]">
          <thead><tr class="border-b border-border text-muted-foreground"><th class="py-2 font-medium">Week of</th><th class="py-2 text-right font-medium">{props.unit}</th></tr></thead>
          <tbody><For each={props.data}>{d => <tr class="border-b border-border/50"><td class="py-2">{d.label}</td><td class="py-2 text-right font-mono">{d.value}</td></tr>}</For></tbody>
        </table>}>
        <div class="relative">
          <svg viewBox={`0 0 ${W} ${H}`} class="block h-auto w-full" role="img" aria-label={`${props.title}. Peak ${props.data[peak()]?.value} in the week of ${props.data[peak()]?.label}. Switch to Table for every value.`}>
            <g aria-hidden="true">
              <For each={ticks()}>{t => (
                <>
                  <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--border)" stroke-width="1" />
                  <text x={PAD.l - 8} y={y(t)} dy="0.32em" text-anchor="end" font-size="11" fill="var(--muted-foreground)" font-family="JetBrains Mono, monospace">{t}</text>
                </>
              )}</For>
              <For each={props.data}>{(d, i) => (
                <>
                  <path d={path(i(), d.value)} fill={BAR} opacity={hover() === undefined || hover() === i() ? 1 : 0.55} />
                  <Show when={i() % 2 === 1 || props.data.length <= 6}>
                    <text x={x(i()) + barW() / 2} y={H - 8} text-anchor="middle" font-size="11" fill="var(--muted-foreground)">{d.label}</text>
                  </Show>
                  <Show when={i() === peak()}>
                    <text x={x(i()) + barW() / 2} y={y(d.value) - 6} text-anchor="middle" font-size="11" font-weight="600" fill="var(--foreground)">{d.value}</text>
                  </Show>
                  {/* Hit target: the whole band, taller than the column. */}
                  <rect x={PAD.l + i() * band()} y={PAD.t} width={band()} height={H - PAD.t - PAD.b} fill="transparent"
                    onMouseEnter={() => setHover(i())} onMouseLeave={() => setHover(undefined)} />
                </>
              )}</For>
            </g>
          </svg>
          <Show when={hover() !== undefined}>
            <div class="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-[0.75rem] shadow-md"
              style={{ left: `${((x(hover()!) + barW() / 2) / W) * 100}%`, top: `${(y(props.data[hover()!].value) / H) * 100}%`, 'margin-top': '-8px' }}>
              <span class="text-muted-foreground">Week of {props.data[hover()!].label}</span>
              <span class="ml-2 font-mono font-medium">{props.data[hover()!].value} {props.unit.toLowerCase()}</span>
            </div>
          </Show>
        </div>
      </Show>
    </figure>
  )
}
