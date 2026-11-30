// Zoom out · level · zoom in, a small group in the page's top bar. Clicking the level fits everything in view, or goes
// back to 100% when already fitted.
import ZoomIn from 'lucide-solid/icons/zoom-in'
import ZoomOut from 'lucide-solid/icons/zoom-out'
import { cx } from '@base/ui'

/** What a canvas exposes so a control outside it can zoom it. */
export interface Camera {
  zoom: () => number
  fitted: () => boolean
  min: number
  max: number
  step: (d: 1 | -1) => void
  fit: () => void
  actual: () => void
}

const MOD = typeof navigator !== 'undefined' && /Mac|iP(hone|ad)/.test(navigator.platform) ? '⌘' : 'Ctrl+'

export function ZoomControl(props: { camera: Camera }) {
  const c = () => props.camera
  const btn = 'grid h-8 w-7 cursor-pointer place-items-center rounded-[9px] text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground disabled:cursor-default disabled:opacity-40'
  return (
    <div class="flex shrink-0 items-center gap-0.5 border-l border-border pl-2.5" role="group" aria-label="Zoom">
      <button type="button" class={btn} onClick={() => c().step(-1)} disabled={c().zoom() <= c().min + 0.001} title={`Zoom out (${MOD}−)`} aria-label="Zoom out"><ZoomOut class="size-4" /></button>
      <button type="button" class={cx('h-8 w-12 cursor-pointer rounded-[9px] text-center text-[13px] tabular-nums text-foreground hover:bg-foreground/[0.05]')}
        onClick={() => (c().fitted() ? c().actual() : c().fit())}
        title={c().fitted() ? 'Fitting the flow to the window · click for 100%' : `Click to fit the flow to the window (${MOD}0)`}>
        {Math.round(c().zoom() * 100)}%
      </button>
      <button type="button" class={btn} onClick={() => c().step(1)} disabled={c().zoom() >= c().max - 0.001} title={`Zoom in (${MOD}+)`} aria-label="Zoom in"><ZoomIn class="size-4" /></button>
    </div>
  )
}
