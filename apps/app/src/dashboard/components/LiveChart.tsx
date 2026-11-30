// A realtime time-series chart on TradingView's Lightweight Charts (canvas, ~45 KB gzipped). The library needs a DOM, and
// the app is prerendered, so it is imported inside onMount and never touches the server build.
//
// `feed` is the data source: it gets the latest value and returns the next one. The default is a random walk so the
// page has something to show; point it at a websocket or poll by passing your own `feed` and `seed`.
import { createEffect, createSignal, on, onCleanup, onMount } from 'solid-js'
import type { IChartApi, ISeriesApi, SeriesType, UTCTimestamp } from 'lightweight-charts'
import { Segmented } from '@base/ui'
import { cssColor, themePainted } from '../stores/theme'

type Point = { time: UTCTimestamp; value: number }
type Candle = { time: UTCTimestamp; open: number; high: number; low: number; close: number }
type Kind = 'line' | 'area' | 'candles'

// The canvas can't read CSS variables, so the theme's colours are copied out of it (and again when the theme changes).
const ink = () => cssColor(getComputedStyle(document.documentElement).getPropertyValue('--chart-1').trim() ? '--chart-1' : '--mark') // the accent as a mark: the brand chart colour, else --mark
const frame = () => ({
  layout: { textColor: cssColor('--muted-foreground') },
  grid: { vertLines: { color: cssColor('--chart-grid') }, horzLines: { color: cssColor('--chart-grid') } },
  rightPriceScale: { borderColor: cssColor('--border') },
  timeScale: { borderColor: cssColor('--border') },
})
const STEPS = 1 // samples per second: one request a second, each a new point (so a candle is the move since the last one)
const DT = 1 / STEPS // seconds between points
const KEEP = 600 // points kept in memory
const WINDOW = 7 // seconds visible, narrow enough that the axis has room for a label every second

// Elapsed time as mm:ss, so the axis starts at 00:00.
const mmss = (t: number) => { const s = Math.max(0, Math.round(t)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }

// A mean-reverting walk: wanders, but is pulled back towards 40 so it never drifts off the scale.
const walk = (v: number) => Math.max(1, v + (40 - v) * 0.04 + (Math.random() - 0.5) * 4)

export function LiveChart(props: { title: string; unit?: string; seed?: number; feed?: (last: number) => number; intervalMs?: number }) {
  const [kind, setKind] = createSignal<Kind>('line')
  const [live, setLive] = createSignal(true)
  const [last, setLast] = createSignal(0)
  let host!: HTMLDivElement
  let chart: IChartApi | undefined
  let series: ISeriesApi<SeriesType> | undefined
  let lib: typeof import('lightweight-charts') | undefined
  let timer: ReturnType<typeof setInterval> | undefined
  let candles: Candle[] = []
  let points: Point[] = []
  let clock = 0 // seconds, advances DT per tick
  let value = props.seed ?? 40

  const at = (t: number) => (Math.round(t / DT) * DT) as UTCTimestamp

  // Starts with a single point at 00:00; the chart then fills and scrolls as ticks arrive.
  const seedHistory = () => {
    clock = -DT
    points = []; candles = []
    push(value)
    setLast(value)
  }

  // Adds one point, and folds it into the candle for its second (opening a new candle when the second changes).
  const push = (v: number) => {
    value = v; clock += DT
    const time = at(clock)
    points.push({ time, value: v })
    if (points.length > KEEP) points.shift()
    const sec = Math.floor(clock) as UTCTimestamp
    const cur = candles[candles.length - 1]
    if (cur && cur.time === sec) { cur.high = Math.max(cur.high, v); cur.low = Math.min(cur.low, v); cur.close = v }
    else candles.push({ time: sec, open: cur ? cur.close : v, high: Math.max(cur?.close ?? v, v), low: Math.min(cur?.close ?? v, v), close: v })
    if (candles.length > KEEP) candles.shift()
    return { point: points[points.length - 1], candle: candles[candles.length - 1] }
  }

  const mount = () => {
    if (!chart || !lib) return
    if (series) chart.removeSeries(series)
    const { LineSeries, AreaSeries, CandlestickSeries, LineStyle } = lib
    const INK = ink()
    const common = { priceLineStyle: LineStyle.Dashed, priceLineColor: INK, lastValueVisible: true }
    if (kind() === 'candles') {
      series = chart.addSeries(CandlestickSeries, { upColor: '#2f9e6e', downColor: '#d64b4b', borderVisible: false, wickUpColor: '#2f9e6e', wickDownColor: '#d64b4b', ...common, priceLineColor: cssColor('--faint') })
      series.setData(candles)
    } else if (kind() === 'area') {
      series = chart.addSeries(AreaSeries, { lineColor: INK, topColor: cssColor('--mark', 0.28), bottomColor: cssColor('--mark', 0), lineWidth: 2, ...common })
      series.setData(points)
    } else {
      series = chart.addSeries(LineSeries, { color: INK, lineWidth: 3, crosshairMarkerRadius: 5, ...common })
      series.setData(points)
    }
    // autoSize resolves the width a frame later. Then show the last WINDOW seconds across the left two thirds of the
    // pane, and leave the right third empty, so the latest value sits 2/3 of the way from the left.
    requestAnimationFrame(() => {
      if (!chart) return
      const bars = kind() === 'candles' ? WINDOW : WINDOW * STEPS
      const spacing = (host.clientWidth * (2 / 3)) / bars
      chart.timeScale().applyOptions({ barSpacing: spacing, rightOffset: bars / 2 })
      chart.timeScale().scrollToRealTime()
    })
  }

  // One tick: a new point. Line/area append it (so every older point shifts left); candles update the current second.
  const tick = () => {
    if (!series) return
    const { point, candle } = push((props.feed ?? walk)(value))
    series.update((kind() === 'candles' ? candle : point) as never)
    setLast(value)
  }

  const run = () => { clearInterval(timer); if (live()) timer = setInterval(tick, props.intervalMs ?? 1000 / STEPS) }

  onMount(async () => {
    lib = await import('lightweight-charts')
    const { createChart, ColorType, CrosshairMode } = lib
    chart = createChart(host, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#5c5a4f', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, attributionLogo: false },
      grid: { vertLines: { color: '#ece8da' }, horzLines: { color: '#ece8da' } },
      rightPriceScale: { borderColor: '#e4e0d3' },
      timeScale: { borderColor: '#e4e0d3', timeVisible: true, secondsVisible: true, tickMarkMaxCharacterLength: 5, tickMarkFormatter: (t: number) => mmss(t) },
      localization: { timeFormatter: (t: number) => mmss(t) },
      crosshair: { mode: CrosshairMode.Magnet },
    })
    chart.applyOptions(frame())
    seedHistory()
    mount()
    run()
  })
  createEffect(on(themePainted, () => { if (chart) { chart.applyOptions(frame()); mount() } }, { defer: true }))
  onCleanup(() => { clearInterval(timer); chart?.remove(); chart = undefined; series = undefined })

  const pick = (k: Kind) => { setKind(k); mount() }
  const toggle = () => { setLive(!live()); run() }

  return (
    <figure class="m-0">
      <figcaption class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span class="flex items-baseline gap-3">
          <span class="font-serif text-[1.0625rem]">{props.title}</span>
          <span class="font-mono text-[0.8125rem] text-muted-foreground" aria-live="off">{last().toFixed(2)}{props.unit ? ` ${props.unit}` : ''}</span>
        </span>
        <span class="flex items-center gap-2">
          <button type="button" aria-pressed={live()} onClick={toggle}
            class="inline-flex h-[2.125rem] items-center gap-2 rounded-[0.625rem] border border-input bg-card px-3 text-[0.8125rem] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <span class={live() ? 'size-2 animate-pulse rounded-full bg-[#2f9e6e]' : 'size-2 rounded-full bg-faint'} />
            {live() ? 'Live' : 'Paused'}
          </button>
          <Segmented label="Chart type" value={kind()} onChange={pick}
            options={[{ value: 'line', label: 'Line' }, { value: 'area', label: 'Area' }, { value: 'candles', label: 'Candles' }]} />
        </span>
      </figcaption>
      <div ref={host} class="h-72 w-full" role="img" aria-label={`${props.title}, a live chart. Latest value ${last().toFixed(2)}.`} />
      {/* The library's license asks for a credit. The logo is off, so this text link carries it. */}
      <p class="m-0 mt-2 text-right text-[0.6875rem] text-faint">
        Charts by <a href="https://www.tradingview.com/" target="_blank" rel="noopener" class="underline decoration-dotted underline-offset-2 hover:text-foreground">TradingView</a>
      </p>
    </figure>
  )
}
