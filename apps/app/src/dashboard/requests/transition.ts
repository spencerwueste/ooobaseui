// Opening a request from a list row as a view transition: the row grows into the request page's header and its id,
// title and status fly to their places there. Going back to the list is a plain navigation, with no transition. The
// names that pair them up live in global.css and only apply while <html data-vt> is set, so nothing else on either page
// is captured.
//
// The dashboard routes on its own (Solid router), so Astro's <ClientRouter /> never sees these navigations: this
// calls the browser's document.startViewTransition directly. Browsers without it, and people who ask for reduced
// motion, just navigate.
const ROW = 'vt-row'
const TIMEOUT = 1000
const canAnimate = () => !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Resolves with the first match for `selector` once it is in the document, or with null after TIMEOUT (pages are lazy,
 * so one may take a moment). Polls with setTimeout: while a transition's update runs the browser pauses rendering, so
 * requestAnimationFrame would never fire.
 */
function appeared(selector: string) {
  return new Promise<Element | null>(resolve => {
    const start = performance.now()
    const tick = () => {
      const el = document.querySelector(selector)
      if (el || performance.now() - start > TIMEOUT) resolve(el)
      else setTimeout(tick, 16)
    }
    tick()
  })
}

/** Runs `update` as a view transition, then clears the names and the row it marked. */
function run(update: () => Promise<void>) {
  const html = document.documentElement
  html.dataset.vt = 'open'
  const t = document.startViewTransition(update)
  t.finished.finally(() => {
    delete html.dataset.vt
    document.querySelectorAll('.' + ROW).forEach(el => el.classList.remove(ROW))
  })
}

/** From a list row to the request page. `row` is the clicked <tr>; `go` navigates. */
export function openRequest(row: HTMLElement | null | undefined, id: string, go: () => void) {
  if (!row || !canAnimate()) return go()
  row.classList.add(ROW)
  run(async () => {
    row.classList.remove(ROW) // the old snapshot is taken; the row may be gone or reused after this
    go()
    await appeared(`.vt-detail[data-request="${CSS.escape(id)}"]`)
  })
}

// From a pane that already shows a request (the Overview's "Waiting on you" details) to that request's page, as one
// piece: the pane grows into the page's whole sheet, its picture cross-fading into the page's, so everything moves
// together instead of a few parts flying. Named under <html data-vt-pane> (global.css), apart from the row
// transition's data-vt, so none of that transition's names are captured.
const PANE = 'vt-pane'

/** From `pane` to the request page, the pane growing into the page's sheet. `go` navigates. */
export function openRequestFromPane(pane: HTMLElement | null | undefined, id: string, go: () => void) {
  if (!pane || !canAnimate()) return go()
  const html = document.documentElement
  html.dataset.vtPane = ''
  pane.classList.add(PANE)
  const done = () => {
    delete html.dataset.vtPane
    document.querySelectorAll('.' + PANE).forEach(el => el.classList.remove(PANE))
  }
  const t = document.startViewTransition(async () => {
    pane.classList.remove(PANE) // the old picture is taken; the new page's sheet takes the name
    go()
    const header = await appeared(`.vt-detail[data-request="${CSS.escape(id)}"]`)
    header?.closest('.vt-sheet')?.classList.add(PANE)
  })
  t.finished.finally(done)
  setTimeout(done, TIMEOUT + 1000) // a skipped transition (a hidden tab) may never settle
  backOnEscape(id)
}

/** Where a pane-opened request goes back to: the pane, found again once the Overview is drawn. */
const PANE_SELECTOR = '[data-component="NeedsAttention"] section[aria-label="Details"]'

/**
 * While that request's page is open, Esc goes back and the page shrinks into the pane it came from: the reverse of
 * openRequestFromPane. Esc inside a field or an editor, or one something else already handled, is left alone; the
 * listener goes away once used or once the page is left another way.
 */
function backOnEscape(id: string) {
  const path = `/requests/${id}`
  const onKey = (e: KeyboardEvent) => {
    if (!location.pathname.endsWith(path)) return document.removeEventListener('keydown', onKey)
    if (e.key !== 'Escape' || e.defaultPrevented) return
    const t = e.target as HTMLElement | null
    if (t?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]')) return
    document.removeEventListener('keydown', onKey)
    e.preventDefault()
    closeToPane()
  }
  document.addEventListener('keydown', onKey)
}

function closeToPane() {
  const sheet = document.querySelector<HTMLElement>('.vt-sheet')
  if (!sheet || !canAnimate()) return history.back()
  const html = document.documentElement
  html.dataset.vtPane = ''
  sheet.classList.add(PANE)
  const done = () => {
    delete html.dataset.vtPane
    document.querySelectorAll('.' + PANE).forEach(el => el.classList.remove(PANE))
  }
  const t = document.startViewTransition(async () => {
    sheet.classList.remove(PANE)
    history.back()
    const pane = await appeared(PANE_SELECTOR) as HTMLElement | null
    // Bring the pane on screen before the new picture is taken, so the page shrinks to where it can be seen.
    pane?.scrollIntoView({ block: 'center' })
    pane?.classList.add(PANE)
  })
  t.finished.finally(done)
  setTimeout(done, TIMEOUT + 1000)
}
