// Confetti for a moment worth marking (approving a request). A Solid take on Magic UI's Confetti and ConfettiButton
// (magicui.design/docs/components/confetti), on the same canvas-confetti library: a burst from the element you
// clicked, then two smaller cannons from the sides. It skips itself for people who asked for reduced motion.
import confetti from 'canvas-confetti'
import { splitProps, type JSX } from 'solid-js'

/** The theme's own colours, read at fire time so dark mode gets its own. */
const palette = () => {
  const css = getComputedStyle(document.documentElement)
  const vars = ['--primary', '--warning', '--destructive', '--info', '--success']
    .map(v => css.getPropertyValue(v).trim()).filter(c => /^#[0-9a-f]{3,8}$/i.test(c))
  return vars.length ? [...vars, '#f8deb1'] : ['#a786ff', '#fd8bbc', '#eca184', '#f8deb1', '#3fb950']
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fire from `from` (its centre) or the middle of the screen. */
export function celebrate(from?: Element | null, options: confetti.Options = {}) {
  if (reduced()) return
  const colors = palette()
  const r = from?.getBoundingClientRect()
  const origin = r ? { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } : { x: 0.5, y: 0.6 }
  void confetti({ particleCount: 90, spread: 70, startVelocity: 38, ticks: 220, origin, colors, zIndex: 9999, disableForReducedMotion: true, ...options })
  // Magic UI's “side cannons”, a beat later and smaller, so the burst carries across the page.
  setTimeout(() => {
    void confetti({ particleCount: 40, angle: 60, spread: 55, startVelocity: 55, origin: { x: 0, y: 0.7 }, colors, zIndex: 9999, disableForReducedMotion: true })
    void confetti({ particleCount: 40, angle: 120, spread: 55, startVelocity: 55, origin: { x: 1, y: 0.7 }, colors, zIndex: 9999, disableForReducedMotion: true })
  }, 180)
}

/** A button that fires confetti from itself when clicked, then runs its own onClick (Magic UI's ConfettiButton). */
export function ConfettiButton(p: JSX.ButtonHTMLAttributes<HTMLButtonElement> & { options?: confetti.Options }) {
  const [own, rest] = splitProps(p, ['options', 'onClick'])
  return (
    <button type="button" {...rest} onClick={e => {
      celebrate(e.currentTarget, own.options)
      if (typeof own.onClick === 'function') (own.onClick as (e: MouseEvent) => void)(e)
    }} />
  )
}
