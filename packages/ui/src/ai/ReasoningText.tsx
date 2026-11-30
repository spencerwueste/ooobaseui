import { createEffect, createMemo, createSignal, createUniqueId, For, mergeProps, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import { cx } from '../cx'

const DEFAULT_DELAYS = [700, 900, 800, 850, 800, 900] as const
const SENTENCE_HEIGHT = 40
const SENTENCE_GAP = 4
const MAX_VIEWPORT_HEIGHT = 180
const FADE_SIZE = 16

interface ReasoningTextProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children'> {
  collapseDelay?: number
  defaultOpen?: boolean
  delays?: readonly number[]
  sentences: readonly string[]
  thinkingLabel?: string
}

interface ReasoningLayoutOptions {
  done: boolean
  fade: { bottom: boolean; top: boolean }
  open: boolean
  revealed: number
  sentenceCount: number
}

interface ScheduleReasoningOptions {
  collapseDelay: number
  delays: readonly number[]
  onComplete: () => void
  onReset: () => void
  onReveal: (count: number) => void
  sentences: readonly string[]
  thinkingDuration: number
}

function getSentenceDelay(delays: readonly number[], index: number) {
  return delays[index] ?? delays.at(-1) ?? 800
}

function getThinkingDuration(sentences: readonly string[], delays: readonly number[]) {
  return sentences.reduce((duration, _sentence, index) => duration + getSentenceDelay(delays, index), 0)
}

function scheduleReasoning(o: ScheduleReasoningOptions) {
  const timers: number[] = []
  const schedule = (delay: number, action: () => void) => {
    timers.push(window.setTimeout(action, delay))
  }
  const clear = () => timers.forEach(timer => window.clearTimeout(timer))

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    schedule(0, o.onComplete)
    return clear
  }

  schedule(0, o.onReset)
  let elapsed = 0
  o.sentences.forEach((_sentence, index) => {
    elapsed += getSentenceDelay(o.delays, index)
    schedule(elapsed, () => o.onReveal(index + 1))
  })
  schedule(o.thinkingDuration + o.collapseDelay, o.onComplete)

  return clear
}

function getReasoningLayout(o: ReasoningLayoutOptions) {
  const expanded = o.done ? o.open : true
  const visibleSentenceCount = o.done ? o.sentenceCount : o.revealed
  const contentHeight =
    visibleSentenceCount > 0 ? visibleSentenceCount * SENTENCE_HEIGHT + (visibleSentenceCount - 1) * SENTENCE_GAP : 0
  const capped = contentHeight > MAX_VIEWPORT_HEIGHT
  const viewportHeight = capped ? MAX_VIEWPORT_HEIGHT : contentHeight
  const scrollable = o.done && o.open
  const translateY = scrollable ? 0 : capped ? MAX_VIEWPORT_HEIGHT - FADE_SIZE - contentHeight : 0
  const showTopFade = scrollable ? o.fade.top : capped
  const showBottomFade = scrollable ? o.fade.bottom : capped
  const maskImage = capped
    ? `linear-gradient(to bottom, transparent 0, black ${showTopFade ? FADE_SIZE : 0}px, black calc(100% - ${showBottomFade ? FADE_SIZE : 0}px), transparent 100%)`
    : 'none'

  return { expanded, maskImage, scrollable, translateY, viewportHeight, visibleSentenceCount }
}

function ReasoningText(props: ReasoningTextProps) {
  const merged = mergeProps({ collapseDelay: 360, defaultOpen: false, delays: DEFAULT_DELAYS as readonly number[], thinkingLabel: 'Thinking…' }, props)
  const [local, rest] = splitProps(merged, ['class', 'collapseDelay', 'defaultOpen', 'delays', 'sentences', 'thinkingLabel'])
  const [phase, setPhase] = createSignal<'done' | 'thinking'>('thinking')
  const [revealed, setRevealed] = createSignal(0)
  const [open, setOpen] = createSignal(local.defaultOpen)
  const [fade, setFade] = createSignal({ bottom: true, top: false })
  let viewport: HTMLDivElement | undefined
  const contentId = createUniqueId()
  const thinkingDuration = createMemo(() => getThinkingDuration(local.sentences, local.delays))

  // Restarts whenever the sentences or the timing props change, as the source's effect does.
  createEffect(() => {
    const sentences = local.sentences
    const defaultOpen = local.defaultOpen
    const clear = scheduleReasoning({
      collapseDelay: local.collapseDelay,
      delays: local.delays,
      onComplete: () => {
        setRevealed(sentences.length)
        setPhase('done')
        setOpen(defaultOpen)
      },
      onReset: () => {
        setPhase('thinking')
        setRevealed(0)
        setOpen(defaultOpen)
      },
      onReveal: setRevealed,
      sentences,
      thinkingDuration: thinkingDuration(),
    })
    onCleanup(clear)
  })

  const done = () => phase() === 'done'
  const layout = createMemo(() =>
    getReasoningLayout({ done: done(), fade: fade(), open: open(), revealed: revealed(), sentenceCount: local.sentences.length }),
  )
  const elapsedSeconds = () => Math.max(1, Math.round(thinkingDuration() / 1000))

  function handleScroll(event: Event & { currentTarget: HTMLDivElement }) {
    if (!layout().scrollable) return
    const el = event.currentTarget
    setFade({ bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1, top: el.scrollTop > 1 })
  }

  function toggleReasoning() {
    const nextOpen = !open()
    if (nextOpen) {
      setFade({ bottom: true, top: false })
      if (viewport) viewport.scrollTop = 0
    }
    setOpen(nextOpen)
  }

  return (
    <div data-slot="reasoning-text" {...rest} class={cx('reasoning-text-root', local.class)} data-phase={phase()}>
      <button
        aria-controls={contentId}
        aria-expanded={layout().expanded}
        aria-label="Toggle thought"
        class={cx('reasoning-text-header', done() && 'reasoning-text-clickable')}
        onClick={() => { if (done()) toggleReasoning() }}
        type="button"
      >
        <Show
          when={done()}
          fallback={
            <span aria-live="polite" class="reasoning-text-label reasoning-text-shimmer">
              {local.thinkingLabel}
            </span>
          }
        >
          <span class="reasoning-text-label">
            <span class="reasoning-text-verb">Thought</span> for {elapsedSeconds()}s
          </span>
          <ChevronDown
            aria-hidden="true"
            class={cx('reasoning-text-chevron', layout().expanded && 'reasoning-text-chevron-expanded')}
            stroke-width={1.5}
          />
        </Show>
      </button>
      <div
        aria-hidden={!layout().expanded}
        class={cx('reasoning-text-collapsible', !layout().expanded && 'reasoning-text-collapsed')}
        id={contentId}
      >
        <div class="reasoning-text-inner">
          <div
            class={cx('reasoning-text-viewport', layout().scrollable && 'reasoning-text-scrollable')}
            onScroll={handleScroll}
            ref={viewport}
            style={{
              height: `${layout().viewportHeight}px`,
              'mask-image': layout().maskImage,
              '-webkit-mask-image': layout().maskImage,
            }}
          >
            <div class="reasoning-text-stream" style={{ transform: `translateY(${layout().translateY}px)` }}>
              <For each={local.sentences.slice(0, layout().visibleSentenceCount)}>
                {sentence => <p class="reasoning-text-sentence">{sentence}</p>}
              </For>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export { ReasoningText }
export type { ReasoningTextProps }
