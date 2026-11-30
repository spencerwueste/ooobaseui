// Ask: point at something on the page and ask AI about it in a small pop-up beside it, instead of a chat off to the side.
//
// Two ways to point:
//  • Highlight text anywhere. An "Ask" pill appears at the end of the selection; it carries the text, plus the tagged
//    thing it sits inside (a row, or the request page you're on via data-ask-scope).
//  • Point mode. Hold ⌥ (or switch it on with the Ask pill at the bottom right, or ⌥A) and anything tagged data-ask is
//    outlined as you move over it: request rows, titles, statuses, charts, stats, team rows. Click to pick it,
//    shift-click to add more to the same question.
//
// The pop-up shows what it has as chips, suggests questions for that kind of thing, answers in place, and can hand
// the conversation over to the Assistant page. What a tag means is in ./context.ts.
import { batch, createEffect, createMemo, createSignal, For, Index, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { useLocation, useNavigate } from '@solidjs/router'
import Sparkles from 'lucide-solid/icons/sparkles'
import X from 'lucide-solid/icons/x'
import Eraser from 'lucide-solid/icons/eraser'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import MousePointerClick from 'lucide-solid/icons/mouse-pointer-click'
import { cx } from '@base/ui'
import { MessageBubble, PromptInput, ThinkingShimmer, Thread, ThreadContent, ThreadScrollToBottom, promptChipClass, type ThreadApi } from '@base/ui/ai'
import { answer, resolve, suggestionsFor, textContext, type AskContext } from './context'
import { askMode, handOff, setAskMode, type AskTurn } from './store'
import { PILL } from '../preview/GoTo'

const UI = '[data-ask-ui]'
const TAG = '[data-ask]'
const W = 440
const mac = typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent)
const inUI = (t: EventTarget | null) => t instanceof Element && !!t.closest(UI)
const tagged = (t: EventTarget | null) => (t instanceof Element && !inUI(t) ? (t.closest(TAG) as HTMLElement | null) : null)
const editable = (n: Node | null) => {
  const el = n instanceof Element ? n : n?.parentElement
  return !!el?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
}
/** The tagged thing (or scope) a node sits in, as a context. */
const around = (n: Node | null) => {
  const el = (n instanceof Element ? n : n?.parentElement)?.closest('[data-ask], [data-ask-scope]') as HTMLElement | null
  const tag = el?.dataset.ask ?? el?.dataset.askScope
  return tag ? resolve(tag) : undefined
}

/** `about` is what was picked when the question was asked: the conversation outlives any one pick. */
type Turn = AskTurn & { state: 'thinking' | 'streaming' | 'done'; full: string; at: number; about: string[] }
/** From the second question on, the pop-up is a conversation: it becomes the kit's Thread, at a fixed height. */
const LONG = 2

export function AskLayer() {
  const loc = useLocation()
  const nav = useNavigate()
  const [alt, setAlt] = createSignal(false)
  const pointing = () => (askMode() || alt()) && !document.body.classList.contains('inspecting')

  // What's picked, and where the pop-up hangs from (an element, or the highlighted range).
  const [ctx, setCtx] = createSignal<AskContext[]>([])
  const [els, setEls] = createSignal<HTMLElement[]>([])
  const [anchor, setAnchor] = createSignal<() => DOMRect>()
  const [turns, setTurns] = createSignal<Turn[]>([])
  const [draft, setDraft] = createSignal('')
  const open = () => !!anchor()

  // The pill at the end of a highlight, before it is turned into a question.
  const [sel, setSel] = createSignal<{ range: Range; text: string }>()
  /** The highlight a question is about, painted with the CSS highlight API while the pop-up is open. */
  const [marked, setMarked] = createSignal<Range>()
  // The outlined element under the pointer and its label.
  const [hover, setHover] = createSignal<{ el: HTMLElement; label: string }>()

  // Re-measure on scroll and resize so the pop-up stays beside what it's about.
  const [tick, setTick] = createSignal(0)
  const bump = () => setTick(t => t + 1)

  const timers: ReturnType<typeof setTimeout>[] = []
  const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0 }
  onCleanup(clearTimers)

  let box: HTMLDivElement | undefined
  let input: HTMLTextAreaElement | undefined
  let threadApi: ThreadApi | undefined

  // Closing the pop-up, or pointing at something new, keeps the conversation: it lasts until you clear it (or hand it
  // to the Assistant page), and answers still streaming carry on in the background.
  const close = () => batch(() => {
    setAnchor(undefined); setCtx([]); setEls([]); setSel(undefined); setMarked(undefined)
  })
  const clearChat = () => batch(() => { clearTimers(); setTurns([]); setDraft('') })

  /** Picks a tagged element: on its own, or added to what's already picked. */
  const pick = (el: HTMLElement, add: boolean) => {
    const c = resolve(el.dataset.ask!)
    if (!c) return
    batch(() => {
      if (add && open()) {
        if (ctx().some(x => x.key === c.key)) return
        setCtx(list => [...list, c]); setEls(list => [...list, el])
      } else {
        setCtx([c]); setEls([el]); setMarked(undefined)
      }
      setAnchor(() => () => el.getBoundingClientRect())
      setSel(undefined)
    })
    queueMicrotask(() => input?.focus())
  }

  /** Turns the highlighted text into a question. */
  const askSelection = () => {
    const s = sel()
    if (!s) return
    const scope = around(s.range.commonAncestorContainer)
    const range = s.range.cloneRange()
    batch(() => {
      setCtx([textContext(s.text), ...(scope ? [scope] : [])]); setEls([])
      setAnchor(() => () => range.getBoundingClientRect())
      setMarked(range)
      setSel(undefined)
    })
    queueMicrotask(() => input?.focus())
  }

  const remove = (key: string) => {
    const i = ctx().findIndex(c => c.key === key)
    if (i < 0) return
    const next = ctx().filter(c => c.key !== key)
    if (!next.length) return close()
    batch(() => { setCtx(next); setEls(list => list.filter(e => e.dataset.ask !== key)) })
  }

  const send = (text: string) => {
    const q = text.trim()
    if (!q || turns().some(t => t.state !== 'done')) return
    const reply = answer(q, ctx())
    const i = turns().length
    setTurns(list => [...list, { q, a: '', full: reply, state: 'thinking', at: Date.now(), about: ctx().map(c => c.label) }])
    setDraft('')
    const set = (patch: Partial<Turn>) => setTurns(list => list.map((t, j) => (j === i ? { ...t, ...patch } : t)))
    const words = reply.split(/(\s+)/)
    timers.push(setTimeout(() => {
      set({ state: 'streaming' })
      words.forEach((_, w) => timers.push(setTimeout(() => set({ a: words.slice(0, w + 1).join(''), ...(w === words.length - 1 ? { state: 'done' } : {}) }), w * 35)))
    }, 900))
  }

  const toAssistant = () => {
    handOff({ context: [...new Set([...turns().flatMap(t => t.about), ...ctx().map(c => c.label)])], turns: turns().filter(t => t.state === 'done').map(({ q, a }) => ({ q, a })) })
    const d = draft().trim()
    clearChat(); close(); setAskMode(false)
    nav(d ? `/assistant?ask=${encodeURIComponent(d)}` : '/assistant')
  }

  // The picked elements keep a solid outline while the pop-up is open.
  createEffect(on(els, (now, before) => {
    before?.forEach(e => e.classList.remove('ask-picked'))
    now.forEach(e => e.classList.add('ask-picked'))
  }))
  onCleanup(() => els().forEach(e => e.classList.remove('ask-picked')))
  createEffect(() => document.body.classList.toggle('asking', pointing()))
  createEffect(on(pointing, p => { if (!p) setHover(undefined) }, { defer: true }))
  createEffect(on(hover, (now, before) => { before?.el.classList.remove('ask-hover'); now?.el.classList.add('ask-hover') }))
  // A new page has new elements.
  createEffect(on(() => loc.pathname, () => { close(); setHover(undefined) }, { defer: true }))
  // Keep the newest answer in view.
  createEffect(on(() => turns().length, () => queueMicrotask(() => threadApi?.scrollToBottom())))
  const long = () => turns().length >= LONG

  onMount(() => {
    const over = (e: PointerEvent) => {
      if (!pointing()) return
      const el = tagged(e.target)
      if (el === hover()?.el) return
      const c = el ? resolve(el.dataset.ask!) : undefined
      setHover(el && c ? { el, label: c.label } : undefined)
    }
    // Capture phase, so links and row clicks underneath never see a pick.
    const swallow = (e: Event) => { if (pointing() && tagged(e.target)) { e.preventDefault(); e.stopPropagation() } }
    const click = (e: MouseEvent) => {
      const el = pointing() ? tagged(e.target) : null
      if (!el) return
      e.preventDefault(); e.stopPropagation()
      pick(el, e.shiftKey)
    }
    const down = (e: PointerEvent) => {
      if (inUI(e.target) || (pointing() && tagged(e.target))) return
      if (open()) close()
    }
    const up = (e: Event) => {
      if (pointing() || inUI(e.target)) return
      // After the browser has settled the selection.
      setTimeout(() => {
        const s = window.getSelection()
        const text = s?.toString().trim() ?? ''
        if (!s || s.isCollapsed || text.length < 2 || editable(s.anchorNode) || inUI(s.anchorNode?.parentElement ?? null)) return setSel(undefined)
        setSel({ range: s.getRangeAt(0).cloneRange(), text })
      })
    }
    const selChange = () => { if (sel() && window.getSelection()?.isCollapsed) setSel(undefined) }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAlt(true)
      if (e.altKey && e.code === 'KeyA') { e.preventDefault(); setAskMode(!askMode()) }
      else if (e.key === 'Escape') {
        if (open()) close()
        else if (sel()) setSel(undefined)
        else if (askMode()) setAskMode(false)
      }
    }
    const keyUp = (e: KeyboardEvent) => { if (e.key === 'Alt') setAlt(false) }
    const blur = () => setAlt(false)
    const move = () => bump()

    document.addEventListener('pointerover', over, true)
    document.addEventListener('pointerdown', swallow, true)
    document.addEventListener('mousedown', swallow, true)
    document.addEventListener('click', click, true)
    document.addEventListener('pointerdown', down)
    document.addEventListener('mouseup', up)
    document.addEventListener('keyup', up)
    document.addEventListener('selectionchange', selChange)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', blur)
    window.addEventListener('scroll', move, true)
    window.addEventListener('resize', move)
    onCleanup(() => {
      document.removeEventListener('pointerover', over, true)
      document.removeEventListener('pointerdown', swallow, true)
      document.removeEventListener('mousedown', swallow, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('mouseup', up)
      document.removeEventListener('keyup', up)
      document.removeEventListener('selectionchange', selChange)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      window.removeEventListener('scroll', move, true)
      window.removeEventListener('resize', move)
      document.body.classList.remove('asking')
      hover()?.el.classList.remove('ask-hover')
    })
  })

  // Where the pop-up goes: under what it's about, or above it when there's more room there. The side is chosen once,
  // when it opens, and kept while answers stream in: above, it is pinned by its bottom edge and grows upward, so it
  // never jumps across what you picked. Either way it is capped to the room on its side and scrolls inside.
  const GAP = 14, EDGE = 8, ROOM = 420
  const side = createMemo(() => {
    const a = anchor()?.()
    if (!a) return 'below'
    const below = window.innerHeight - a.bottom - GAP - EDGE, above = a.top - GAP - EDGE
    return below >= ROOM || below >= above ? 'below' : 'above'
  })
  const place = (): JSX.CSSProperties => {
    tick()
    const a = anchor()?.()
    if (!a) return {}
    const vw = window.innerWidth, vh = window.innerHeight
    const left = `${Math.min(Math.max(EDGE, a.left), vw - W - EDGE)}px`
    const room = Math.max(160, side() === 'below' ? vh - a.bottom - GAP - EDGE : a.top - GAP - EDGE)
    const size = { 'max-height': `${room}px`, height: `${Math.min(turns().length ? (long() ? 560 : 460) : 340, room)}px` }
    return side() === 'below' ? { left, top: `${a.bottom + GAP}px`, ...size } : { left, bottom: `${vh - a.top + GAP}px`, ...size }
  }
  const pillAt = () => {
    tick()
    const s = sel()
    if (!s) return
    const rects = s.range.getClientRects()
    const r = rects[rects.length - 1] ?? s.range.getBoundingClientRect()
    return { left: Math.min(r.right + 6, window.innerWidth - 80), top: Math.max(8, r.top - 30) }
  }
  const hoverAt = () => {
    tick()
    const hv = hover()
    if (!hv) return
    const r = hv.el.getBoundingClientRect()
    return { left: Math.max(8, r.left), top: r.top > 30 ? r.top - 26 : r.bottom + 4 }
  }
  // The highlighted text stays marked while you type in the pop-up (focus there clears the browser's own selection).
  createEffect(() => {
    const hl = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights
    const r = marked()
    if (!hl || typeof Highlight === 'undefined') return
    if (r && open()) hl.set('ask', new Highlight(r)); else hl.delete('ask')
  })
  onCleanup(() => (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights?.delete('ask'))

  const busy = () => turns().some(t => t.state !== 'done')
  const suggestions = () => suggestionsFor(ctx())

  return (
    <div data-ask-ui>
      {/* What the pointer is over, while pointing: the label the AI will get. */}
      <Show when={hoverAt()}>{p => (
        <div class="pointer-events-none fixed z-[60] flex items-center gap-1.5 rounded-md bg-foreground px-2 py-1 text-[0.6875rem] font-medium text-background shadow-md"
          style={{ left: `${p().left}px`, top: `${p().top}px` }}>
          <Sparkles class="size-3" stroke-width={2} />{hover()!.label}
          <span class="font-normal opacity-60">{open() ? '· click, or ⇧-click to add' : '· click to ask'}</span>
        </div>
      )}</Show>

      {/* The pill at the end of a highlight. Pressing it keeps the selection (mousedown is held off). */}
      <Show when={!open() && pillAt()}>{p => (
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={askSelection}
          class="fixed z-[60] flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-[0.75rem] font-medium text-foreground shadow-[0_4px_16px_rgb(0_0_0/0.14)] outline-none duration-150 animate-in fade-in-0 zoom-in-95 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          style={{ left: `${p().left}px`, top: `${p().top}px` }}>
          <Sparkles class="size-3.5 text-primary" stroke-width={2} />Ask
        </button>
      )}</Show>

      <Show when={open()}>
        <div ref={box} role="dialog" aria-label="Ask AI"
          class={cx('fixed z-[60] flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-[0_16px_48px_rgb(0_0_0/0.18)] duration-150 animate-in fade-in-0 zoom-in-95',
            side() === 'below' ? 'origin-top-left slide-in-from-top-1' : 'origin-bottom-left slide-in-from-bottom-1')}
          style={{ ...place(), width: `${W}px` }}>
          <header class="flex items-center gap-2 px-3 pb-1 pt-2.5">
            <Sparkles class="size-3.5 shrink-0 text-primary" stroke-width={1.75} />
            <span class="flex-1 text-[0.75rem] font-medium text-muted-foreground">Ask about {ctx().length > 1 ? `${ctx().length} things` : 'this'}</span>
            <Show when={turns().length}>
              <button type="button" onClick={clearChat} title="Start over: clears this conversation"
                class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1.5 text-[0.6875rem] font-medium text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground">
                <Eraser class="size-3" stroke-width={2} />Clear chat
              </button>
            </Show>
            <button type="button" aria-label="Close" onClick={close}
              class="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground">
              <X class="size-3.5" stroke-width={1.75} />
            </button>
          </header>

          {/* Nothing asked yet: questions that fit what was picked. After that, the conversation, in the same Thread and
              bubbles the Assistant page uses. Index (not For) keeps each message mounted while its answer streams. */}
          <Show when={turns().length} fallback={
            <ul class="m-0 flex min-h-0 flex-1 list-none flex-col gap-0.5 overflow-y-auto px-3 pb-2 pt-0">
              <For each={suggestions()}>{s => (
                <li><button type="button" onClick={() => send(s)}
                  class="w-full cursor-pointer rounded-lg border-0 bg-transparent px-2 py-1.5 text-left text-[0.8125rem] text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent">{s}</button></li>
              )}</For>
            </ul>}>
            <Thread class="min-h-0 flex-1" apiRef={a => (threadApi = a)}>
              <ThreadContent class="justify-end gap-4 px-3 pb-4 pt-2">
                <Index each={turns()}>{(t, i) => (
                  <>
                    {/* What this question was about, whenever it changed from the one before. */}
                    <Show when={i === 0 || turns()[i - 1]?.about.join('|') !== t().about.join('|')}>
                      <p class="m-0 flex items-center gap-2 text-[0.6875rem] text-faint before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                        <span class="max-w-[80%] truncate">{t().about.join(' · ')}</span>
                      </p>
                    </Show>
                    <MessageBubble from="user" time={t().at} class="px-3! py-1.5! text-[0.8125rem] leading-snug">{t().q}</MessageBubble>
                    <Show when={t().state !== 'thinking'} fallback={<ThinkingShimmer class="text-[0.8125rem]" label="Looking at what you picked" />}>
                      <MessageBubble from="assistant" time={t().at} streaming={t().state === 'streaming'} class="max-w-full! whitespace-pre-line text-[0.8125rem] leading-relaxed">{t().full}</MessageBubble>
                    </Show>
                  </>
                )}</Index>
              </ThreadContent>
              <ThreadScrollToBottom />
            </Thread>
          </Show>

          {/* The Assistant's own composer, compact, with what you picked as chips inside it. */}
          <div class="px-2">
            <PromptInput compact value={draft()} onValueChange={setDraft} pending={busy()} textareaRef={el => (input = el)}
              placeholder={turns().length ? 'Ask a follow-up…' : 'Ask about this…'} onSubmit={v => send(v)}
              context={<For each={ctx()}>{c => (
                <button type="button" class={cx(promptChipClass, 'max-w-full')} title={c.label} aria-label={`Remove ${c.label}`} onClick={() => remove(c.key)}>
                  <span class="truncate">{c.label}</span><X stroke-width={1.75} />
                </button>
              )}</For>} />
          </div>

          <footer class="flex items-center justify-between gap-2 px-3 py-2 text-[0.6875rem] text-faint">
            <span>{ctx().some(c => c.kind !== 'text') ? '⇧-click more things to add them' : 'Hold ⌥ to point at more'}</span>
            <button type="button" onClick={toAssistant}
              class="inline-flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1.5 py-0.5 text-[0.6875rem] font-medium text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground">
              Open in Assistant<ArrowUpRight class="size-3" stroke-width={2} />
            </button>
          </footer>
        </div>
      </Show>
    </div>
  )
}

/** The Ask pill for the row of pills at the bottom right (beside Inspect): switches point mode on and off. */
export function AskToggle() {
  return (
    <button type="button" data-ask-ui aria-pressed={askMode()} title={`Point at anything and ask AI about it (hold ${mac ? '⌥' : 'Alt'}, or ${mac ? '⌥' : 'Alt+'}A)`}
      onClick={() => setAskMode(!askMode())}
      class={cx(PILL, askMode() ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
      <MousePointerClick class="size-4" stroke-width={1.75} />{askMode() ? 'Pointing' : 'Ask'}
    </button>
  )
}
