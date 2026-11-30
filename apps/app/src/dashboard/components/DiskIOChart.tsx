// A live multi-drive I/O chart: read (solid) and write (dashed) throughput in MB/s for every drive, one point per
// 100 ms, on Lightweight Charts (canvas). Elapsed mm:ss axis from 00:00 with a label every second, latest value 2/3
// across, and a full screen mode. The library needs a DOM and the app is prerendered, so it is imported in onMount.
//
// `feed` returns the next sample for every drive: [{ read, write }, ...] in the order of `drives`. The default
// simulates idle drives with bursts of sequential reads and write-cache flushes. Replace it with real counters:
// sample bytes-read / bytes-written per device, then divide the difference by the elapsed seconds.
import { createEffect, createSignal, For, on, onCleanup, onMount } from 'solid-js'
import { Maximize2, Minimize2 } from 'lucide-solid'
import type { IChartApi, ISeriesApi, UTCTimestamp } from 'lightweight-charts'
import { chartSeries, cssColor, themePainted } from '../stores/theme'

// The canvas can't read CSS variables, so the theme's colours are copied out of it (and again when the theme changes).
const frame = () => ({
  layout: { textColor: cssColor('--muted-foreground') },
  grid: { vertLines: { color: cssColor('--chart-grid') }, horzLines: { color: cssColor('--chart-grid') } },
  rightPriceScale: { borderColor: cssColor('--border') },
  timeScale: { borderColor: cssColor('--border') },
})

export type IO = { read: number; write: number }

// One hue per drive; the read line is solid and the write line dashed, so 20 lines still tell apart.
// The series colours follow the theme (Theme → Charts): the kit's, or led by the accent. Ten drives at most.
const [COLORS, setColors] = createSignal(chartSeries())
const color = (i: number) => COLORS()[i % COLORS().length]
const DRIVES = Array.from({ length: 10 }, (_, i) => `sd${String.fromCharCode(97 + i)}`)
const WINDOW = 7 // seconds visible, narrow enough that the axis has room for a label every second
const STEP = 0.1 // seconds per point: each point is the average over 100 ms, not a single 1 ms reading
const PER_SEC = 1 / STEP

const mmss = (t: number) => { const s = Math.max(0, Math.round(t)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }

// One channel of a simulated drive, called once per 100 ms: eases towards a target, picks a new burst now and then
// (`burstsPerSec` of them), otherwise idles.
function channel(idle: number, peak: number, burstsPerSec: number) {
  let value = idle, target = idle, left = 0
  return () => {
    if (left > 0) left--
    else if (Math.random() < burstsPerSec / PER_SEC) { target = peak * (0.35 + Math.random() * 0.65); left = PER_SEC * (2 + Math.floor(Math.random() * 6)) }
    else target = idle
    value += (target - value) * 0.2 + (Math.random() - 0.5) * peak * 0.05
    return Math.max(0, value)
  }
}

export function simulatedDrives(n = DRIVES.length): () => IO[] {
  // Each drive gets its own speed class (a slow disk, a SATA SSD, an NVMe) and its own burstiness.
  const drives = Array.from({ length: n }, (_, i) => {
    const peak = [90, 190, 450, 1200][i % 4]
    return { read: channel(2, peak, 0.06 + (i % 3) * 0.05), write: channel(1, peak * 0.5, 0.05 + (i % 4) * 0.03) }
  })
  return () => drives.map(d => ({ read: d.read(), write: d.write() }))
}

export function DiskIOChart(props: { title?: string; drives?: string[]; feed?: () => IO[]; intervalMs?: number }) {
  const names = props.drives ?? DRIVES
  const [live, setLive] = createSignal(true)
  const [full, setFull] = createSignal(false)
  const [now, setNow] = createSignal<IO[]>(names.map(() => ({ read: 0, write: 0 })))
  const [hidden, setHidden] = createSignal<ReadonlySet<number>>(new Set())
  let fig!: HTMLElement
  let host!: HTMLDivElement
  let chart: IChartApi | undefined
  let reads: ISeriesApi<'Line'>[] = []
  let writes: ISeriesApi<'Line'>[] = []
  let timer: ReturnType<typeof setInterval> | undefined
  let n = 0 // points so far; time = n * STEP seconds, so the axis starts at 00:00
  const feed = props.feed ?? simulatedDrives(names.length)

  const tick = () => {
    if (!reads.length) return
    const s = feed()
    const time = (Math.round(n * STEP * 10) / 10) as UTCTimestamp
    s.forEach((io, i) => { reads[i]?.update({ time, value: io.read }); writes[i]?.update({ time, value: io.write }) })
    if (n % 5 === 0) setNow(s) // the legend refreshes twice a second, so the digits stay readable
    n++
  }

  // Show the last WINDOW seconds across the left two thirds, so the latest sample sits 2/3 of the way across. Run again
  // whenever the pane changes size (full screen on or off), since the spacing is worked out from its width.
  const layout = () => requestAnimationFrame(() => {
    if (!chart) return
    chart.timeScale().applyOptions({ barSpacing: (host.clientWidth * (2 / 3)) / (WINDOW * PER_SEC), rightOffset: (WINDOW * PER_SEC) / 2 })
    chart.timeScale().scrollToRealTime()
  })
  // Full screen: the chart fills the window at once (a fixed overlay), and also asks the browser for real full screen,
  // which can be refused (an embedded pane, an iframe), in which case the overlay alone does the job.
  const enter = () => { setFull(true); layout(); fig.requestFullscreen?.().catch(() => {}) }
  const exit = () => { setFull(false); if (document.fullscreenElement) void document.exitFullscreen(); layout() }
  const onFull = () => { if (!document.fullscreenElement && full()) setFull(false); layout() } // the browser's own Esc
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && full()) exit() }
  const toggleFull = () => (full() ? exit() : enter())
  const run = () => { clearInterval(timer); if (live()) timer = setInterval(tick, props.intervalMs ?? STEP * 1000) }

  onMount(async () => {
    const lib = await import('lightweight-charts')
    const { createChart, ColorType, CrosshairMode, LineSeries, LineStyle } = lib
    chart = createChart(host, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#5c5a4f', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, attributionLogo: false },
      grid: { vertLines: { color: '#ece8da' }, horzLines: { color: '#ece8da' } },
      rightPriceScale: { borderColor: '#e4e0d3', scaleMargins: { top: 0.1, bottom: 0 } }, // no bottom margin: the floor is 0
      timeScale: { borderColor: '#e4e0d3', timeVisible: true, secondsVisible: true, tickMarkMaxCharacterLength: 5, tickMarkFormatter: (x: number) => mmss(x) },
      localization: { timeFormatter: (x: number) => mmss(x), priceFormatter: (p: number) => p.toFixed(1) },
      crosshair: { mode: CrosshairMode.Magnet },
    })
    // Throughput can't be negative, so pin the floor at 0 and let only the top autoscale.
    const floor = (orig: () => { priceRange: { minValue: number; maxValue: number } | null } | null) => {
      const r = orig(); if (r?.priceRange) r.priceRange.minValue = 0; return r
    }
    // 20 price labels on the axis would be a pile; the legend carries the latest values instead.
    const base = { autoscaleInfoProvider: floor, lastValueVisible: false, priceLineVisible: false, crosshairMarkerRadius: 3, priceFormat: { type: 'custom' as const, formatter: (p: number) => p.toFixed(1), minMove: 0.1 } }
    names.forEach((_, i) => {
      writes.push(chart!.addSeries(LineSeries, { ...base, color: color(i), lineWidth: 1, lineStyle: LineStyle.Dashed }))
      reads.push(chart!.addSeries(LineSeries, { ...base, color: color(i), lineWidth: 2 }))
    })
    chart.applyOptions(frame())
    document.addEventListener('fullscreenchange', onFull)
    document.addEventListener('keydown', onKey)
    layout()
    tick()
    run()
  })
  createEffect(on(themePainted, () => {
    setColors(chartSeries())
    chart?.applyOptions(frame())
    writes.forEach((s, i) => s.applyOptions({ color: color(i) })); reads.forEach((s, i) => s.applyOptions({ color: color(i) }))
  }, { defer: true }))
  onCleanup(() => {
    document.removeEventListener('fullscreenchange', onFull); document.removeEventListener('keydown', onKey)
    clearInterval(timer); chart?.remove(); chart = undefined; reads = []; writes = []
  })

  const toggle = () => { setLive(!live()); run() }
  const flip = (i: number) => {
    const next = new Set(hidden())
    if (next.has(i)) next.delete(i); else next.add(i)
    setHidden(next)
    reads[i]?.applyOptions({ visible: !next.has(i) }); writes[i]?.applyOptions({ visible: !next.has(i) })
  }
  const btn = 'inline-flex h-[2.125rem] items-center gap-2 rounded-[0.625rem] border border-input bg-card px-3 text-[0.8125rem] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <figure ref={fig} class={full() ? 'fixed inset-0 z-50 m-0 flex flex-col bg-card p-6' : 'm-0'}>
      <figcaption class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span class="font-serif text-[1.0625rem]">{props.title ?? 'Disk I/O (simulated)'}
          <span class="ml-3 font-mono text-[0.75rem] text-muted-foreground">MB/s · solid read, dashed write</span>
        </span>
        <span class="flex items-center gap-2">
          <button type="button" aria-pressed={live()} onClick={toggle} class={btn}>
            <span class={live() ? 'size-2 animate-pulse rounded-full bg-[#2f9e6e]' : 'size-2 rounded-full bg-faint'} />
            {live() ? 'Live' : 'Paused'}
          </button>
          <button type="button" onClick={toggleFull} aria-label={full() ? 'Exit full screen' : 'Full screen'} title={full() ? 'Exit full screen (Esc)' : 'Full screen'}
            class="grid size-[2.125rem] place-items-center rounded-[0.625rem] border border-input bg-card text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {full() ? <Minimize2 class="size-4" stroke-width={1.75} /> : <Maximize2 class="size-4" stroke-width={1.75} />}
          </button>
        </span>
      </figcaption>
      {/* One chip per drive: its latest read / write, and a click hides or shows both of its lines. */}
      <ul class="m-0 mb-3 grid list-none grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-1.5 p-0">
        <For each={names}>{(name, i) => (
          <li>
            <button type="button" aria-pressed={!hidden().has(i())} onClick={() => flip(i())}
              class={`flex w-full items-center gap-2 rounded-lg border border-border px-2 py-1 text-left font-mono text-[0.75rem] outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring ${hidden().has(i()) ? 'opacity-40' : ''}`}>
              <span class="size-2 shrink-0 rounded-full" style={{ background: color(i()) }} />
              <span class="text-foreground">{name}</span>
              <span class="ml-auto text-muted-foreground">{now()[i()]?.read.toFixed(0)} / {now()[i()]?.write.toFixed(0)}</span>
            </button>
          </li>
        )}</For>
      </ul>
      <div ref={host} class={full() ? 'min-h-0 w-full flex-1' : 'h-80 w-full'} role="img" aria-label={`${props.title ?? 'Disk I/O'}, a live chart of read and write throughput for ${names.length} drives.`} />
      {/* The library's license asks for a credit. The logo is off, so this text link carries it. */}
      <p class="m-0 mt-2 text-right text-[0.6875rem] text-faint">
        Charts by <a href="https://www.tradingview.com/" target="_blank" rel="noopener" class="underline decoration-dotted underline-offset-2 hover:text-foreground">TradingView</a>
      </p>
    </figure>
  )
}
