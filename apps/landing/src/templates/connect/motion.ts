// Motion for the "Connect" template: scroll-linked transforms (hero shape, demo card, headline) on one rAF loop, and
// one-shot entrances (stats roll, cards fan out, reveals) on IntersectionObservers. Curves were measured off the
// reference page frame by frame; the comments give the ranges.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T & HTMLElement>(s)

  const shapeScale = $('[data-shape-scale]')
  const shapeRotate = $('[data-shape-rotate]')
  const demo = $('[data-demo-scale]')
  const fade = $('[data-fade-scale]')

  // Scroll-linked pieces.
  //  - hero shape: scale 0.8 → 1.25 and y 10 → 150px over the first 1750px; its inner layer turns −10° → 40°.
  //  - demo card: scale 0.75 → 1 between 150px and 950px of scroll.
  //  - "Consumer-grade…" headline: opacity 0 → 1 and scale 0.95 → 1 as it climbs from 70% of the viewport to its sticky spot.
  let ticking = false
  const frame = () => {
    ticking = false
    const y = scrollY
    const vh = innerHeight
    const p = clamp(y / 1750)
    if (shapeScale) shapeScale.style.transform = `translateY(${lerp(10, 150, p)}px) scale(${lerp(0.8, 1.25, p)})`
    // Measured: −10° → 4.7° over the first 750px, then faster to 40° by 1750px.
    const turn = y < 750 ? lerp(-10, 4.7, y / 750) : lerp(4.7, 40, clamp((y - 750) / 1000))
    if (shapeRotate) shapeRotate.style.transform = `rotate(${turn}deg)`
    if (demo) demo.style.transform = `scale(${lerp(0.75, 1, clamp((y - 150) / 800))})`
    if (fade) {
      const top = fade.parentElement!.getBoundingClientRect().top
      const t = clamp((vh * 0.7 - top) / (vh * 0.33))
      fade.style.opacity = String(t)
      fade.style.transform = `scale(${lerp(0.95, 1, t)})`
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame) } }
  if (reduce) {
    if (fade) { fade.style.opacity = '1'; fade.style.transform = 'none' }
  } else {
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    frame()
  }

  // Rolling numbers: each digit's reel slides from 0 to its target, starting ~0.45s after the line is in view.
  const odometers = document.querySelectorAll<HTMLElement>('[data-odometer]')
  const roll = (el: HTMLElement) => {
    el.querySelectorAll<HTMLElement>('.tc-digit').forEach((d, i) => {
      const reel = d.querySelector<HTMLElement>('.tc-digit-reel')!
      const n = Number(d.dataset.target)
      d.style.animationDelay = `${450 + i * 60}ms`
      reel.style.transition = reduce ? 'none' : `transform 1.6s cubic-bezier(0.16, 1, 0.3, 1) ${450 + i * 60}ms`
      reel.style.transform = `translateY(${-n * 10}%)`
      d.classList.add('is-rolling')
    })
  }
  const odoIO = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { roll(e.target as HTMLElement); odoIO.unobserve(e.target) }
  }, { rootMargin: '0px 0px -10% 0px' })
  odometers.forEach(o => odoIO.observe(o))

  // Cards: stacked in the middle until the row's top passes ~45% of the viewport, then spring out (once).
  const cards = $('[data-cards]')
  if (cards && !reduce) {
    cards.setAttribute('data-stacked', '')
    const cardsIO = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { cards.removeAttribute('data-stacked'); cardsIO.disconnect() }
    }, { rootMargin: '0px 0px -55% 0px' })
    cardsIO.observe(cards)
  }

  // Plain reveals.
  const revealIO = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target) }
  }, { rootMargin: '0px 0px -12% 0px' })
  document.querySelectorAll('[data-reveal]').forEach(el => revealIO.observe(el))

  // Marquee speed: ~82px a second whatever the content width.
  const track = $('.tc-marquee-track')
  if (track) {
    const setSpeed = () => track.style.setProperty('--marquee-dur', `${track.scrollWidth / 2 / 82}s`)
    setSpeed()
    document.fonts?.ready.then(setSpeed)
  }

  // FAQ: the question pill grows from its own width to the full row, then the answer opens under it.
  document.querySelectorAll<HTMLButtonElement>('.tc-faq-q').forEach(btn => {
    const pill = btn.querySelector<HTMLElement>('.tc-faq-pill')!
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true'
      // Pin the current width in px so the browser can animate between two lengths.
      pill.style.setProperty('--pill-w', `${pill.getBoundingClientRect().width}px`)
      pill.getBoundingClientRect()
      if (open) {
        const title = pill.querySelector<HTMLElement>('.tc-faq-title')!
        const natural = Math.min(title.scrollWidth + 48, btn.getBoundingClientRect().width - 84)
        btn.setAttribute('aria-expanded', 'false')
        pill.style.setProperty('--pill-w', `${natural}px`)
        pill.addEventListener('transitionend', () => pill.style.removeProperty('--pill-w'), { once: true })
      } else {
        btn.setAttribute('aria-expanded', 'true')
        pill.style.removeProperty('--pill-w')
      }
    })
  })
}
