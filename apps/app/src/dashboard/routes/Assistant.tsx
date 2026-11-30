// A sample AI chat page built from the kit's chat components (@base/ui/ai, ported from Pasta UI). Nothing here talks
// to a model. The chat starts empty; whatever you send gets a canned reply that goes through the same states a real
// one would (sending, read, thinking, typing, streaming). Name a component in your message ("show me the ToolResult
// component", or just "tool result") and the reply carries that component, live, with sample data.
//
// Every component and its sample data is in ../assistant/demos.tsx; the full list with a "Test in chat" button each is
// at /assistant/components (routes/AssistantComponents.tsx), which sends you back here with `?show=<Name>`.
import { createEffect, createSignal, For, on, onCleanup, onMount, Show } from 'solid-js'
import { createStore } from 'solid-js/store'
import { Dynamic } from 'solid-js/web'
import { A, useSearchParams } from '@solidjs/router'
import LayoutGrid from 'lucide-solid/icons/layout-grid'
import PanelRight from 'lucide-solid/icons/panel-right'
import { buttonClass } from '@base/ui'
import {
  Attachments, DocumentReference, FollowUp, MessageBubble, MessageQueue, PromptInput, ThinkingShimmer, Thread, ThreadContent, ThreadScrollToBottom,
  type ThreadApi,
  type AttachmentItem, type MessageStatus, type QueuedMessage,
} from '@base/ui/ai'
import { account } from '../auth'
import { Page } from '../components/Page'
import { DEMOS, demoByName, demosNamedIn, promptFor } from '../assistant/demos'
import { bySlug } from '../../gallery'
import { takeHandoff } from '../ask/store'

type Live = { id: string; from: 'user' | 'assistant' | 'system'; text: string; time: number; status?: MessageStatus; streaming?: boolean; demos?: string[] }

const now = () => Date.now()
const uid = () => Math.random().toString(36).slice(2, 9)
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

const REPLIES: [RegExp, string][] = [
  [/legal|slow|approval/i, 'Legal is the bottleneck: its median time to decide is 4.1 days against 2.4 across all teams, and most of that is requests waiting on more information. Routing those back to the requester on day one would recover about a day and a half.'],
  [/budget|cost|spend|amount/i, 'Open requests add up to $412,300 this month. Three of them, all from Finance, make up just over half of that, so those are the ones worth reading first.'],
  [/draft|write|email/i, 'Here is a short draft: “Hi all, from Monday any request that needs more information goes back to its owner the same day, with the missing fields listed. Nothing else about the process changes.” I can tighten it or change the tone.'],
]
/** What the assistant says back, and which components (by name) it shows under it. */
function answer(text: string): { text: string; demos: string[] } {
  const named = demosNamedIn(text)
  if (named.length === 1) return { text: `Here is ${named[0].name}. ${named[0].about}`, demos: [named[0].name] }
  if (named.length) return { text: `Here are ${named.map(d => d.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}, each with sample data.`, demos: named.map(d => d.name) }
  const canned = REPLIES.find(([re]) => re.test(text))?.[1]
  return { text: canned ?? `This is a sample chat, so I can only pretend. Type the name of any of the ${DEMOS.length} chat components, for example “ToolResult” or “todo list”, and I’ll show it here.`, demos: [] }
}

const STARTERS = [
  { id: 's1', label: promptFor('ToolResult') },
  { id: 's2', label: 'Show me TodoList and PlanApprovalCard' },
  { id: 's3', label: promptFor('Citations') },
  { id: 's4', label: 'Why did approvals slow down in November?' },
]

export default function Assistant() {
  let thread: ThreadApi | undefined
  const timers: ReturnType<typeof setTimeout>[] = []
  const later = (ms: number, fn: () => void) => { timers.push(setTimeout(fn, ms)) }
  onCleanup(() => timers.forEach(clearTimeout))

  const [live, setLive] = createStore<Live[]>([])
  const [phase, setPhase] = createSignal<'idle' | 'thinking' | 'typing' | 'streaming'>('idle')
  const [queue, setQueue] = createSignal<QueuedMessage[]>([])
  const [files, setFiles] = createSignal<AttachmentItem[]>([])
  const pending = () => phase() !== 'idle'
  /** The document for the panel on the right (a component such as ResearchReport), and whether the panel is open.
   *  The page bar's panel button toggles it; it stays disabled until the chat has produced a document. */
  const [doc, setDoc] = createSignal<string | null>(null)
  const [open, setOpen] = createSignal(false)
  const panel = () => (open() ? doc() : null)
  const setPanel = (name: string) => { setDoc(name); setOpen(true) }
  const panelDemo = () => (doc() ? demoByName(doc()!) : undefined)

  const run = (text: string) => {
    const id = uid()
    setLive(live.length, { id, from: 'user', text, time: now(), status: 'sending' })
    setPhase('thinking')
    const mark = (status: MessageStatus) => setLive(m => m.id === id, 'status', status)
    later(350, () => mark('sent'))
    later(800, () => mark('read'))
    later(1500, () => setPhase('typing'))
    later(2200, () => {
      const reply = answer(text), rid = uid()
      setLive(live.length, { id: rid, from: 'assistant', text: reply.text, time: now(), streaming: true })
      setPhase('streaming')
      // The components arrive once the sentence introducing them has streamed in.
      later(reply.text.split(/\s+/).length * 40 + 300, () => {
        setLive(m => m.id === rid, 'demos', reply.demos)
        const doc = reply.demos.find(n => demoByName(n)?.panel)
        if (doc) setPanel(doc)
        setPhase('idle')
        const [next, ...rest] = queue()
        if (next) { setQueue(rest); run(next.content) }
      })
    })
  }
  /** While a reply is on its way, what you send waits in the queue (so the prompt is never locked). */
  const send = (text: string) => {
    const t = text.trim()
    if (!t) return
    setFiles([])
    if (pending()) setQueue(q => [...q, { id: uid(), content: t, status: 'queued' }])
    else run(t)
  }
  createEffect(on(() => [live.length, phase(), queue().length, live[live.length - 1]?.demos], () => queueMicrotask(() => thread?.scrollToBottom()), { defer: true }))

  // "Test in chat" on the components page arrives as ?show=<Name>: ask for that component, then tidy the address.
  const [params, setParams] = useSearchParams<{ show?: string; ask?: string }>()
  onMount(() => {
    // A conversation carried over from the Ask pop-up: what was pointed at, what was said, and a question left unsent.
    const h = takeHandoff()
    if (h) {
      const t = now()
      setLive([
        { id: uid(), from: 'system', text: `From Ask · ${h.context.join(' · ')}`, time: t },
        ...h.turns.flatMap(x => [{ id: uid(), from: 'user' as const, text: x.q, time: t, status: 'read' as const }, { id: uid(), from: 'assistant' as const, text: x.a, time: t }]),
      ])
    }
    if (params.ask) { const q = params.ask; setParams({ ask: undefined }, { replace: true }); if (h) run(q) }
    const name = params.show
    if (!name) return
    setParams({ show: undefined }, { replace: true })
    const demo = bySlug(DEMOS, name)
    if (demo) run(promptFor(demo.name))
  })

  const first = () => (account.session().data?.user.name || '').split(' ')[0]

  return (
    <Page crumbs={[{ label: 'Assistant' }]}
      actions={<>
        <A href="/assistant/components" class={buttonClass('outline')}><LayoutGrid class="size-4" stroke-width={1.75} />Components</A>
        <button type="button" disabled={!doc()} onClick={() => setOpen(o => !o)} aria-pressed={!!panel()}
          aria-label={panel() ? 'Close side panel' : 'Open side panel'} title={doc() ? `${panel() ? 'Close' : 'Open'} ${panelDemo()?.panel?.title}` : 'Nothing to show in the side panel yet'}
          class={buttonClass('outline', 'md', `w-8 px-0 ${panel() ? 'bg-secondary' : ''}`)}>
          <PanelRight class="size-4" stroke-width={1.75} />
        </button>
      </>}>
      <div class="relative flex h-full min-h-[28rem]">
      <div class="flex min-w-0 flex-1 flex-col">
        {/* `relative`, so absolutely placed bits inside (screen-reader text, indicators) scroll with the thread. */}
        <Thread class="flex-1" apiRef={a => (thread = a)}>
          <ThreadContent class="gap-0">
          <Show when={live.length} fallback={
            // Nothing said yet: a greeting and a few things to try.
            <div class="mx-auto flex w-full flex-1 max-w-xl flex-col justify-center gap-6 px-5 py-10">
              <div>
                <h1 class="m-0 font-serif text-[1.75rem] font-normal leading-tight">{first() ? `Hello, ${first()}.` : 'Hello.'} What shall we look at?</h1>
                <p class="m-0 mt-2 text-[0.875rem] text-muted-foreground">
                  A sample chat. Name any chat component in your message and the reply shows it; the{' '}
                  <A href="/assistant/components" class="text-primary">components page</A> lists all {DEMOS.length}.
                </p>
              </div>
              <FollowUp title="Try one of these" items={STARTERS} onSelect={i => send(i.label)} />
            </div>}>
            <div class="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 pb-6 pt-14">
              <For each={live}>{m => (
                <>
                  <MessageBubble from={m.from} time={m.time} status={m.status} streaming={m.streaming} class={m.from === 'assistant' ? 'max-w-full!' : undefined}>{m.text}</MessageBubble>
                  <For each={m.demos}>{name => {
                    const d = demoByName(name)!
                    return (
                      <div class="min-w-0 animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                        <p class="m-0 mb-2 font-mono text-[0.6875rem] text-faint">{name}</p>
                        {/* A long document opens beside the chat; the reply keeps a card that points to it. */}
                        <Show when={d.panel} fallback={<Dynamic component={d.render} />}>{p => (
                          <DocumentReference label="Report" title={p().title} metadata={p().meta}
                            excerpt={panel() === name ? 'Open on the right.' : 'Closed. Open it again to read it beside the chat.'} onOpen={() => setPanel(name)} />
                        )}</Show>
                      </div>
                    )
                  }}</For>
                </>
              )}</For>
              <Show when={phase() === 'thinking'}><ThinkingShimmer /></Show>
              <Show when={phase() === 'typing'}><MessageBubble from="assistant" typing /></Show>
            </div>
          </Show>
          </ThreadContent>
          <ThreadScrollToBottom />
        </Thread>

        {/* The composer: what is waiting to be sent, what is attached, then the prompt. Voice input is on the components
            page (VoiceInput), and in the chat by name. */}
        <div class="shrink-0 px-5 pb-4 pt-2">
          <div class="mx-auto flex max-w-3xl flex-col gap-2">
            <Show when={queue().length}>
              <MessageQueue items={queue()} onReorder={setQueue} onRemove={id => setQueue(q => q.filter(i => i.id !== id))}
                onMoveToTop={id => setQueue(q => [...q.filter(i => i.id === id), ...q.filter(i => i.id !== id)])}
                onSendNow={id => { const m = queue().find(i => i.id === id); setQueue(q => q.filter(i => i.id !== id)); if (m) setLive(live.length, { id: uid(), from: 'user', text: m.content, time: now(), status: 'sent' }) }} />
            </Show>
            <Show when={files().length}>
              <Attachments items={files()} onRemove={id => setFiles(f => f.filter(i => i.id !== id))} />
            </Show>
            <PromptInput placeholder="Ask something, or name a component…" onSubmit={v => send(v)}
              onFilesChange={fs => setFiles(fs.map((f, i) => ({ id: `${i}-${f.name}`, name: f.name, size: size(f.size), status: 'ready', kind: f.type.startsWith('image/') ? 'image' : f.type === 'application/pdf' ? 'pdf' : 'file' })))} />
          </div>
        </div>
      </div>

      {/* The panel on the right: slides open beside the chat (over it on a narrow window) for a long document. */}
      <aside aria-label={panelDemo()?.panel?.title ?? 'Document'} aria-hidden={!panel() || undefined} inert={!panel() || undefined}
        class={`shrink-0 overflow-hidden border-border bg-card transition-[width] duration-300 ease-out motion-reduce:transition-none max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-30 max-lg:shadow-xl ${panel() ? 'w-[min(36rem,100%)] border-l' : 'w-0'}`}>
        {/* The document fills the panel edge to edge and scrolls itself; the page bar's panel button closes it. */}
        <div class="h-full w-[min(36rem,100vw)]">
          <Show when={panelDemo()} keyed>{d => <Dynamic component={d.render} fill />}</Show>
        </div>
      </aside>
      </div>
    </Page>
  )
}
