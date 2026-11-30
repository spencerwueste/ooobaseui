import { createSignal, createUniqueId, For, onCleanup, onMount, Show, splitProps, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { cx } from '../cx'

interface ResearchReportSection {
  content: JSX.Element
  id: string
  title: string
  level?: 2 | 3
}

interface ResearchReportSource {
  id: string
  label: string
  url?: string
}

interface ResearchReportProps extends JSX.HTMLAttributes<HTMLElement> {
  generatedAt?: string
  onOpenSource?: (id: string) => void
  sections: ResearchReportSection[]
  sources?: ResearchReportSource[]
  summary: string
  summaryTitle?: string
  title: string
  /** Fill the box it sits in (a side panel, say), edge to edge: no rounded card, no shadow, and the full height
   *  instead of a 36rem cap. Added in base. */
  fill?: boolean
}

function ResearchReport(props: ResearchReportProps) {
  const [l, rest] = splitProps(props, ['class', 'fill', 'generatedAt', 'onOpenSource', 'sections', 'sources', 'summary', 'summaryTitle', 'title'])
  const instanceId = createUniqueId()
  let viewportRef!: HTMLElement
  let toggleRef!: HTMLButtonElement
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [contentsOpen, setContentsOpen] = createSignal(false)
  const [progress, setProgress] = createSignal(0)
  const contentsId = `${instanceId}-contents`
  const sources = () => l.sources ?? []
  const summaryTitle = () => l.summaryTitle ?? 'Executive summary'
  const entries = () => [
    { title: l.title, level: 1 },
    { title: summaryTitle(), level: 2 },
    ...l.sections.map(section => ({ title: section.title, level: section.level ?? 2 })),
    ...(sources().length ? [{ title: 'Sources', level: 2 }] : []),
  ]

  // Sections fade up once, the first time they come into the scroll viewport.
  let observer: IntersectionObserver | undefined
  onMount(() => {
    observer = new IntersectionObserver(
      found => {
        for (const entry of found) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-inview', '')
          observer?.unobserve(entry.target)
        }
      },
      { root: viewportRef, threshold: 0.15 },
    )
    viewportRef.querySelectorAll('.rich-report-section:not([data-inview])').forEach(el => observer!.observe(el))
    onCleanup(() => observer?.disconnect())
  })
  const watch = (el: HTMLElement) => {
    if (observer) observer.observe(el)
  }

  function jumpTo(index: number) {
    const target = viewportRef.querySelector<HTMLElement>(`[data-report-heading="${index}"]`)
    if (!target) return
    viewportRef.scrollTo({
      top: target.getBoundingClientRect().top - viewportRef.getBoundingClientRect().top + viewportRef.scrollTop - 32,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    setActiveIndex(index)
    target.focus({ preventScroll: true })
    setContentsOpen(false)
  }

  function onScroll() {
    const top = viewportRef.getBoundingClientRect().top
    let current = 0
    viewportRef.querySelectorAll<HTMLElement>('[data-report-heading]').forEach((heading, index) => {
      if (heading.getBoundingClientRect().top <= top + 80) current = index
    })
    setActiveIndex(current)
    const range = viewportRef.scrollHeight - viewportRef.clientHeight
    setProgress(range > 0 ? Math.min(1, Math.max(0, viewportRef.scrollTop / range)) : 0)
  }

  return (
    <article
      data-slot="research-report"
      {...rest}
      class={cx('relative isolate overflow-hidden font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', l.fill ? 'flex h-full flex-col bg-card' : 'rounded-[16px] bg-background shadow-card', l.class)}
    >
      {/* Reading progress, pinned to the report's top edge. It sits outside the scrolling area (the source made it
          sticky inside it), so it can't drift when the area scrolls or bounces. */}
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5">
        <div class="rich-report-progress h-full origin-left bg-foreground/60" style={{ transform: `scaleX(${progress()})` }} />
      </div>
      <div
        class="absolute top-12 left-3 z-20"
        onMouseEnter={() => setContentsOpen(true)}
        onMouseLeave={() => setContentsOpen(false)}
        onFocusOut={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setContentsOpen(false)
        }}
      >
        <button
          ref={toggleRef}
          type="button"
          aria-label="Table of contents"
          aria-expanded={contentsOpen()}
          aria-controls={contentsId}
          class="flex w-10 flex-col items-start gap-2.5 rounded px-2 py-3 focus-visible:outline-2 focus-visible:outline-ring"
          onClick={() => setContentsOpen(open => !open)}
        >
          <For each={entries()}>{(entry, index) => (
            <span
              class={cx(
                'h-0.5 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]',
                index() === activeIndex() ? 'w-6 bg-foreground' : entry.level === 3 ? 'w-2.5 bg-foreground/20' : 'w-4 bg-foreground/20',
              )}
            />
          )}</For>
        </button>
        {/* Escape dismisses the navigation from any of its buttons. */}
        <nav
          onKeyDown={event => {
            if (event.key === 'Escape') {
              setContentsOpen(false)
              toggleRef.focus()
            }
          }}
          id={contentsId}
          aria-label="Table of contents"
          hidden={!contentsOpen()}
          class="absolute top-0 left-0 w-64 origin-top-left overflow-hidden rounded-[16px] bg-card shadow-card transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] sm:w-72 starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100"
        >
          <div class="max-h-[min(32rem,70vh)] [scrollbar-width:none] overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,#000_12px,#000_calc(100%-24px),transparent)] px-5 py-3 [&::-webkit-scrollbar]:hidden">
            <p class="m-0 mb-4 text-[11px] font-[450] text-muted-foreground">Table of contents</p>
            <ol class="m-0 list-none space-y-3 p-0">
              <For each={entries()}>{(entry, index) => (
                <li>
                  <button
                    type="button"
                    aria-current={index() === activeIndex() ? 'location' : undefined}
                    onClick={() => jumpTo(index())}
                    class={cx(
                      'w-full rounded text-left text-sm leading-6 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                      entry.level === 3 && 'pl-4',
                      index() === activeIndex() ? 'font-medium text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {entry.title}
                  </button>
                </li>
              )}</For>
            </ol>
          </div>
        </nav>
      </div>
      <section
        ref={viewportRef}
        // The scroll viewport must be keyboard-scrollable.
        tabIndex={0}
        aria-label={`${l.title} report`}
        class={cx('[scrollbar-width:none] overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden', l.fill ? 'min-h-0 flex-1' : 'max-h-[36rem]')}
        onScroll={onScroll}
      >
        <div class="mx-auto box-content max-w-[42rem] px-14 py-12 sm:px-20">
          <h2 data-report-heading="0" tabIndex={-1} class="m-0 mb-9 font-sans text-2xl leading-snug font-medium tracking-[-0.05px] text-foreground outline-none sm:text-[28px]">
            {l.title}
          </h2>
          <section class="mb-8">
            <h3 data-report-heading="1" tabIndex={-1} class="m-0 mb-3 font-sans text-xl font-medium tracking-[-0.05px] text-foreground outline-none">
              {summaryTitle()}
            </h3>
            <p class="m-0 text-sm leading-6 whitespace-pre-line text-muted-foreground">{l.summary}</p>
            <Show when={l.generatedAt}>
              <p class="m-0 mt-3 text-xs leading-5 text-muted-foreground">{l.generatedAt}</p>
            </Show>
          </section>
          <For each={l.sections}>{(section, index) => (
            <section class="rich-report-section mb-8" ref={watch}>
              <Dynamic
                component={section.level === 3 ? 'h4' : 'h3'}
                data-report-heading={index() + 2}
                tabIndex={-1}
                class={cx('m-0 mb-3 font-sans font-medium tracking-[-0.05px] text-foreground outline-none', section.level === 3 ? 'text-base' : 'text-xl')}
              >
                {section.title}
              </Dynamic>
              <div class="text-sm leading-6 whitespace-pre-line text-muted-foreground [&_p]:m-0 [&_p+p]:mt-4 [&_strong]:font-medium [&_strong]:text-foreground">
                {section.content}
              </div>
            </section>
          )}</For>
          <Show when={sources().length > 0}>
            <section>
              <h3 data-report-heading={l.sections.length + 2} tabIndex={-1} class="m-0 mb-3 font-sans text-xl font-medium text-foreground outline-none">
                Sources
              </h3>
              <ol class="m-0 list-inside list-decimal space-y-2 p-0 text-sm leading-6 text-muted-foreground">
                <For each={sources()}>{source => (
                  <li>
                    <Show
                      when={l.onOpenSource}
                      fallback={
                        <Show when={source.url} fallback={source.label}>
                          <a href={source.url} target="_blank" rel="noreferrer" class="text-inherit underline underline-offset-4 hover:text-foreground">
                            {source.label}
                          </a>
                        </Show>
                      }
                    >
                      <button type="button" class="text-left underline underline-offset-4 hover:text-foreground" onClick={() => l.onOpenSource?.(source.id)}>
                        {source.label}
                      </button>
                    </Show>
                  </li>
                )}</For>
              </ol>
            </section>
          </Show>
        </div>
      </section>
    </article>
  )
}

export { ResearchReport }
export type { ResearchReportSection, ResearchReportSource, ResearchReportProps }
export default ResearchReport
