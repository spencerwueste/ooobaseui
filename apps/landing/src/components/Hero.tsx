import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import { ButtonLink } from '@base/ui'

/** `photo` lives in public/photos/; until it's there the slide shows a labelled slot with `brief` (what to shoot). */
type Slide = { tag: string; title: string; photo: string; brief: string }

// Example copy: replace with your product's.
const HERO = {
  headline: ['Every request,', 'decided on time.'] as const,
  sub: 'Requests from every team land in one queue sorted by deadline, get checked against your rules, and leave an audit trail anyone can review.',
  primary: { label: 'Talk to sales', href: '#contact' },
  secondary: { label: 'See the product', href: '#product' },
}
const SLIDES: Slide[] = [
  { tag: 'Queue', title: 'Every team’s requests, one queue, sorted by due time', photo: '/photos/mso-queue.jpg', brief: 'Hands on a laptop at a desk, soft daylight' },
  { tag: 'Routing', title: 'Rules checked the moment a request arrives', photo: '/photos/mso-routing.jpg', brief: 'Someone signing a form on a clipboard' },
  { tag: 'Rules', title: 'Publish a rule once, every team sees it', photo: '/photos/mso-rules.jpg', brief: 'Hands holding a tablet, reviewing' },
]

export default function Hero() {
  const [index, setIndex] = createSignal(1)
  let scroller: HTMLDivElement | undefined

  // Native horizontal scroll with snap: the browser handles swiping, trackpads and shift+wheel. We only track which
  // card is centred (to dim the others) and start on the middle one so both neighbours peek in.
  const slideEls = () => [...(scroller?.querySelectorAll<HTMLElement>('[data-slide]') ?? [])]
  const centre = (i: number, smooth: boolean) => {
    const el = slideEls()[i]
    if (!scroller || !el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollTo({ left: el.offsetLeft - (scroller.clientWidth - el.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'instant' })
  }
  const onScroll = () => {
    if (!scroller) return
    const mid = scroller.scrollLeft + scroller.clientWidth / 2
    let best = 0, bestD = Infinity
    slideEls().forEach((el, i) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i } })
    setIndex(best)
  }
  onMount(() => {
    centre(1, false)
    let raf = 0
    const handler = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll) }
    scroller?.addEventListener('scroll', handler, { passive: true })
    onCleanup(() => scroller?.removeEventListener('scroll', handler))
  })

  return (
    <section aria-labelledby="hero-title" class="px-3 pb-10 sm:px-6 lg:px-10">
      <div class="relative mx-auto max-w-[1840px] overflow-hidden rounded-[28px] bg-peri-wash">
        <Lines />
        <div class="relative z-10 flex flex-col items-center px-5 pt-16 text-center sm:pt-28">
          <h1 id="hero-title" class="display rise m-0 max-w-[16ch] text-balance text-[clamp(38px,4.7vw,76px)] leading-[1.05] tracking-[-0.01em] text-indigo-ink md:max-w-none">
            {HERO.headline[0]} <span class="text-indigo md:block">{HERO.headline[1]}</span>
          </h1>
          <p class="rise m-0 mt-7 max-w-[56ch] text-[17px] leading-relaxed text-muted-foreground sm:text-[19px]" style={{ 'animation-delay': '80ms' }}>{HERO.sub}</p>
          <div class="rise mt-9 flex flex-wrap justify-center gap-3" style={{ 'animation-delay': '140ms' }}>
            <ButtonLink href={HERO.primary.href} variant="primary" size="lg">{HERO.primary.label}</ButtonLink>
            <ButtonLink href={HERO.secondary.href} size="lg" class="bg-white/80">{HERO.secondary.label} <span aria-hidden="true">→</span></ButtonLink>
          </div>
        </div>

        <div class="relative z-10 mt-14 pb-12 sm:mt-20 sm:pb-16">
          <div ref={scroller} role="region" aria-roledescription="carousel" aria-label="Product highlights" tabIndex={0}
            class="no-scrollbar flex snap-x snap-mandatory gap-[2%] overflow-x-auto overscroll-x-contain [--edge:4%] [--w:88%] md:[--edge:11%] md:[--w:74%]">
            {/* End spacers (not padding: browsers drop a scroller's end padding) so the first and last cards can centre. */}
            <div aria-hidden="true" class="shrink-0 basis-[var(--edge)]" />
            <For each={SLIDES}>{(s, i) => {
              const active = () => i() === index()
              return (
                <article data-slide aria-roledescription="slide" aria-label={`${i() + 1} of ${SLIDES.length}: ${s.tag}`}
                  onClick={() => !active() && centre(i(), true)}
                  class={`chamfer relative shrink-0 basis-[var(--w)] snap-center snap-always overflow-hidden bg-indigo-ink text-white transition-[opacity,transform] duration-400 ${active() ? 'opacity-100' : 'cursor-pointer opacity-60 md:scale-[0.97]'}`}>
                  <Photo src={s.photo} brief={s.brief} />
                  <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(12,14,36,0.78),rgba(12,14,36,0.25)_45%,rgba(12,14,36,0)_70%)]" />
                  <div class="relative flex min-h-[460px] flex-col justify-end p-6 sm:min-h-[540px] sm:p-10 lg:min-h-[640px] lg:p-12">
                    <p class="m-0 font-mono text-[12px] tracking-[0.14em] text-white/75">[{s.tag.toUpperCase()}]</p>
                    <h2 class="m-0 mt-4 max-w-[19ch] text-[clamp(26px,3.2vw,44px)] font-medium leading-[1.06] tracking-[-0.03em]">{s.title}</h2>
                    <a href="#product" class="mt-6 inline-flex w-fit items-center gap-2 font-mono text-[13px] text-white/85 no-underline hover:text-white">
                      <svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true"><path d="M0 0l7 4-7 4z" fill="currentColor" /></svg>
                      Read more
                    </a>
                  </div>
                </article>
              )
            }}</For>
            <div aria-hidden="true" class="shrink-0 basis-[var(--edge)]" />
          </div>
        </div>
      </div>
    </section>
  )
}

/** A full-bleed photo. If the file isn't in public/photos (or fails to load), a labelled slot says what to shoot. */
const Photo = (p: { src: string; brief: string }) => {
  const [missing, setMissing] = createSignal(false)
  let img: HTMLImageElement | undefined
  onMount(() => { if (img && img.complete && img.naturalWidth === 0) setMissing(true) })
  return (
    <Show when={!missing()} fallback={<PhotoSlot src={p.src} brief={p.brief} />}>
      <img ref={img} src={p.src} alt="" loading="lazy" decoding="async" onError={() => setMissing(true)} class="absolute inset-0 size-full object-cover" />
    </Show>
  )
}
const PhotoSlot = (p: { src: string; brief: string }) => (
  <div aria-hidden="true" class="absolute inset-0 bg-[#2a2f63]">
    <div class="absolute inset-x-6 top-6 rounded-lg border border-dashed border-white/30 p-4 font-mono text-[11px] leading-relaxed text-white/70 sm:inset-x-auto sm:right-8 sm:top-8 sm:max-w-[340px]">
      PHOTO · {p.brief}<br /><span class="text-white/45">public{p.src}</span>
    </div>
  </div>
)

/** Thin dotted lines across the panel, like routes between teams. */
const Lines = () => (
  <svg aria-hidden="true" class="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 1600 1400">
    <g fill="none" stroke="#2f3572" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="2 5" vector-effect="non-scaling-stroke">
      <path d="M0 40 L260 300 L340 560 L250 760" /><path d="M0 260 L150 470 L200 700" />
      <path d="M1600 380 L1500 380 L1330 430 L1220 520" /><path d="M1600 640 L1480 690 L1420 820" />
      <path d="M300 1400 L330 1250 L470 1150" /><path d="M760 1400 L900 1280 L1080 1230" /><path d="M1300 1400 L1420 1300 L1600 1240" />
    </g>
  </svg>
)
