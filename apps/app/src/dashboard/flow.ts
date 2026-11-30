// Moving between the steps of a flow (the invitation path, the previews of it) as a view transition, Typeform-style:
// the current card slides up and out, the next slides up into its place (and down, going back). The logo, the step
// bar and the dot backdrop stay where they are. The names that pick those parts out live in global.css and apply only
// while <html data-flow> is set, so nothing else is captured.
//
// A screen shows the *committed* step, not the live one: when the live step changes, the change is committed inside
// document.startViewTransition, so the browser has the old card to animate away from. Solid writes the DOM
// synchronously when a signal is set, so the update needs no waiting (and must not wait on requestAnimationFrame,
// which the browser pauses while a transition's update runs).
import { createEffect, createSignal, on, type Accessor } from 'solid-js'

const canAnimate = () => !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs `update` as a step transition, sliding forward (up) or back (down). Without the API it just runs. */
export function flowTransition(update: () => void, direction: 'forward' | 'back' = 'forward') {
  if (!canAnimate()) return update()
  const html = document.documentElement
  html.dataset.flow = direction
  const t = document.startViewTransition(update)
  t.finished.finally(() => { if (html.dataset.flow === direction) delete html.dataset.flow })
}

/** Resolves once the dashboard has drawn a page (its <main id="main"> has content that is not the lazy page's
 *  "Loading…" placeholder, marked data-page-loading in Shell.tsx), or after `ms`. Polls with setTimeout: the browser
 *  pauses requestAnimationFrame while a transition's update runs. */
function dashboardDrawn(ms = 2500) {
  return new Promise<void>(resolve => {
    const start = performance.now()
    const drawn = () => {
      const main = document.querySelector('#main')
      return !!main?.textContent?.trim() && !main.querySelector('[data-page-loading]')
    }
    const tick = () => {
      if (drawn() || performance.now() - start > ms) resolve()
      else setTimeout(tick, 16)
    }
    tick()
  })
}

/**
 * From the end of a flow (the welcome splash) into the dashboard: `go` navigates or flips whatever gate shows the
 * dashboard, and the splash swells and fades away as the dashboard settles in beneath it. The transition waits for
 * the dashboard's first page to draw, so it never fades into a blank shell. Without the API, `go` just runs.
 */
export function leaveFlow(go: () => void | Promise<void>) {
  if (!canAnimate()) { void go(); return }
  const html = document.documentElement
  html.dataset.flow = 'leave'
  const t = document.startViewTransition(async () => { await go(); await dashboardDrawn() })
  t.finished.finally(() => { if (html.dataset.flow === 'leave') delete html.dataset.flow })
}

/**
 * The step to draw, following `live`. Each change slides; a step that comes earlier in `order` slides back. `hold`
 * names in-between states (loading) that keep the current card on screen until the next real step is ready, and a
 * step reached from one of those just appears.
 */
export function createFlow<K extends string>(live: Accessor<K>, opts: { order: readonly K[]; hold?: (k: K) => boolean }) {
  const [view, setView] = createSignal<K>(live())
  createEffect(on(live, next => {
    const current = view()
    if (next === current || opts.hold?.(next)) return
    if (opts.hold?.(current)) return setView(() => next)
    const back = opts.order.indexOf(next) > -1 && opts.order.indexOf(next) < opts.order.indexOf(current)
    flowTransition(() => setView(() => next), back ? 'back' : 'forward')
  }, { defer: true }))
  return view
}
