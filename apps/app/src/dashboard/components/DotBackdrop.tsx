// A still halftone of dots behind the centred sign-in pages, after Searchable's verify screen: a grid of dots whose
// size follows a density field of soft clouds spread over the whole page, with a quiet clearing where the content
// sits. Drawn once on one canvas; decorative only (aria-hidden).
import { onCleanup, onMount } from 'solid-js'

/** Clouds as [x, y, radius x, radius y, strength], in page fractions. Laid out like the reference: a heavy column
 *  top-left of centre, wings left and right, and a second mass below the content. */
const CLOUDS: [number, number, number, number, number][] = [
  [0.40, 0.10, 0.10, 0.14, 1.0],
  [0.34, 0.30, 0.09, 0.10, 0.9],
  [0.60, 0.20, 0.08, 0.13, 0.65],
  [0.72, 0.12, 0.06, 0.08, 0.55],
  [0.28, 0.45, 0.10, 0.08, 0.65],
  [0.74, 0.38, 0.08, 0.10, 0.6],
  [0.47, 0.84, 0.08, 0.10, 0.95],
  [0.30, 0.92, 0.11, 0.09, 0.75],
  [0.71, 0.84, 0.08, 0.12, 0.7],
  [0.86, 0.55, 0.09, 0.14, 0.35],
  [0.14, 0.62, 0.10, 0.16, 0.35],
  [0.13, 0.18, 0.08, 0.10, 0.3],
  [0.88, 0.20, 0.07, 0.10, 0.3],
]

/** Smooth 2D value noise in [0, 1]. */
function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export function DotBackdrop() {
  let canvas!: HTMLCanvasElement

  onMount(() => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    /** Grid step in px; the largest dot nearly fills it. */
    const STEP = 9, MAX_R = 3.4
    let cols = 0, rows = 0, w = 0, h = 0
    /** The content the clearing goes round: the card drawn beside this canvas (AuthPages' Card), or whatever a
     *  page marks with data-dots-clear (the welcome splash). */
    const card = canvas.parentElement?.querySelector<HTMLElement>('.flow-card, [data-dots-clear]') ?? null

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / STEP) + 1; rows = Math.ceil(h / STEP) + 1
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      // The theme's indigo (--ring: brighter than --primary's navy, which turns grey once faded), read live so the
      // dots follow the theme; opacity carries the density.
      // A page on a dark ground (the welcome splash) sets --dots to a light colour instead.
      const css = getComputedStyle(canvas)
      ctx.fillStyle = css.getPropertyValue('--dots').trim() || css.getPropertyValue('--ring').trim() || '#454c95'
      // The clearing behind the content: the card's own box (it already has its padding round the text), fading back
      // to full strength over FADE px outside it, so a tall form is as clear as a short one.
      const FADE = 96
      const area = canvas.getBoundingClientRect(), box = card?.getBoundingClientRect()
      const left = box ? box.left - area.left : w * 0.3, right = box ? box.right - area.left : w * 0.7
      const top = box ? box.top - area.top : h * 0.3, bottom = box ? box.bottom - area.top : h * 0.7
      for (let r = 0; r < rows; r++) {
        const y = r * STEP + STEP / 2, fy = y / h
        for (let c = 0; c < cols; c++) {
          const x = c * STEP + STEP / 2, fx = x / w
          let d = 0
          for (const [bx, by, sx, sy, k] of CLOUDS) {
            const dx = (fx - bx) / sx
            const dy = (fy - by) / sy
            d += k * Math.exp(-(dx * dx + dy * dy))
          }
          // Texture, slightly stretched along rows, so the clouds break up instead of reading as smooth blobs.
          const n = noise(c * 0.08, r * 0.14) * 0.65 + noise(c * 0.3, r * 0.45) * 0.35
          d = d * (0.35 + n * 1.1) + (n - 0.5) * 0.1
          d = d > 0 ? Math.pow(d, 1.35) * 1.15 : 0 // sharper edges: clumps, not fog
          const ox = Math.max(left - x, 0, x - right), oy = Math.max(top - y, 0, y - bottom)
          const t = Math.min(1, Math.hypot(ox, oy) / FADE)
          d *= t * t * (3 - 2 * t) // smoothstep: nothing over the card, full clouds FADE px out
          if (d < 0.16) continue
          const radius = Math.min(MAX_R, 0.55 + d * 2.4)
          ctx.globalAlpha = Math.min(0.7, 0.18 + d * 0.42)
          ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    // Still: drawn once, and again only when the page or the card changes size (an error line, a step's longer form).
    const ro = new ResizeObserver(() => { size(); draw() })
    ro.observe(canvas)
    if (card) ro.observe(card)
    size(); draw()
    onCleanup(() => ro.disconnect())
  })

  return <canvas ref={canvas} aria-hidden="true" class="flow-backdrop pointer-events-none absolute inset-0 -z-10 size-full" />
}
