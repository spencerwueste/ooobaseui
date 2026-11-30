// Everything that happened to a request and the conversation about it, in the side column of its page. Ported from
// Pixposa's LetterActivity (lettero/web/src/components/LetterActivity.tsx), React to Solid; when that changes, re-port
// rather than patch this copy.
//
// One list, newest first: the request's history (created, submitted, decided) and the threads people started about it,
// interleaved by time so a note sits beside the step it was written about. A search and an All · Comments · History
// filter narrow the list without splitting it, and the composer sits under it. Threads are one level deep.
//
// Like the other request parts it never reaches into a store: the page passes the comments and what to do with a new,
// edited or deleted one, so the gallery can run it on a demo's own state.
import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { Avatar } from '@base/ui/avatar'
import { cx } from '@base/ui'
import ArrowUp from 'lucide-solid/icons/arrow-up'
import Check from 'lucide-solid/icons/check'
import CornerDownRight from 'lucide-solid/icons/corner-down-right'
import ListFilter from 'lucide-solid/icons/list-filter'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import Ellipsis from 'lucide-solid/icons/ellipsis'
import Pencil from 'lucide-solid/icons/pencil'
import Reply from 'lucide-solid/icons/reply'
import Search from 'lucide-solid/icons/search'
import X from 'lucide-solid/icons/x'
import type { Comment, Request } from '../../data/fake'

/** How long ago, the way a feed says it. Exact time rides in the tooltip. */
function ago(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const seconds = Math.round((Date.now() - then) / 1000)
  if (seconds < 45) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  // Past a month the interval stops meaning anything; the date does.
  return new Date(iso).toLocaleDateString()
}
const exact = (iso: string) => new Date(iso).toLocaleString()

/** "Jane Smith" as "Jane S.": the first name and only the last initial. An address or a single word stays as it is. */
function shortName(name: string): string {
  const words = name.trim().split(/\s+/)
  if (name.includes('@') || words.length < 2) return name
  return `${words[0]} ${words[words.length - 1][0].toUpperCase()}.`
}

/** "Submitted for review" read after a name: "Sam R. submitted for review". */
const asVerb = (what: string) => what.charAt(0).toLowerCase() + what.slice(1)

/** Shown only while you hover or focus its item (the `group/item` around it), and hung below the card in the gap
 *  between items like the AI chat's MessageBubble does, so it takes no space. Screens without hover always show it. */
const Time = (p: { at: string; class?: string }) => (
  <span class={cx('absolute left-0 top-full font-mono text-[0.6875rem] leading-5 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/item:opacity-100 group-focus-within/item:opacity-100 [@media(hover:none)]:opacity-100', p.class)} title={exact(p.at)}>{ago(p.at)}</span>
)

const Face = (p: { name: string }) => (
  <span title={p.name} class="size-9 shrink-0 self-center"><Avatar name={p.name} class="size-9" /></span>
)

const ICON_BTN = 'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-45'
const CARD = 'rounded-xl border shadow-[0_1px_2px_rgb(0_0_0/0.03)]'
const TOKEN = 'inline-flex h-7 items-center gap-1 rounded-md bg-selected pl-1.5 pr-0.5 text-xs text-primary'

/** A small popover that closes on a pick, a click outside or Escape. `up` opens it above its trigger. */
function Popover(p: { trigger: (open: () => void, isOpen: boolean) => JSX.Element; children: (close: () => void) => JSX.Element; up?: boolean; align?: 'start' | 'end' }) {
  const [open, setOpen] = createSignal(false)
  let root!: HTMLDivElement
  const away = (e: MouseEvent) => { if (!root.contains(e.target as Node)) setOpen(false) }
  onMount(() => document.addEventListener('mousedown', away))
  onCleanup(() => document.removeEventListener('mousedown', away))
  return (
    <div ref={root} class="relative" onKeyDown={e => { if (e.key === 'Escape' && open()) { e.stopPropagation(); setOpen(false) } }}>
      {p.trigger(() => setOpen(!open()), open())}
      <Show when={open()}>
        <div role="menu" class={cx('absolute z-30 min-w-40 rounded-xl border border-border bg-card p-1 shadow-lg', p.up ? 'bottom-full mb-1' : 'top-full mt-1', p.align === 'start' ? 'left-0' : 'right-0')}>
          {p.children(() => setOpen(false))}
        </div>
      </Show>
    </div>
  )
}
const Item = (p: { onClick: () => void; disabled?: boolean; danger?: boolean; children: JSX.Element }) => (
  <button type="button" role="menuitem" disabled={p.disabled} onClick={p.onClick}
    class={cx('flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 text-left text-[0.8125rem] hover:bg-accent disabled:pointer-events-none disabled:opacity-45', p.danger && 'text-destructive')}>
    {p.children}
  </button>
)

/**
 * The comment box. One component for all three jobs (new comment, reply, edit), because they differ only in
 * placeholder and what the submit does. It grows with what is typed rather than scrolling inside four lines.
 */
function Composer(p: {
  placeholder: string
  submitLabel: string
  /** Resolves when the write lands; throwing leaves the text in the box. */
  onSubmit: (body: string) => Promise<void> | void
  onCancel?: () => void
  /** What the box starts with; changing it (another comment picked for editing) replaces the text. */
  initial?: string
  /** Changing this puts the cursor in the box (a reply or an edit was just started). */
  focusSignal?: unknown
  /** A token at the start of the line (who a reply answers). Backspace in an empty box removes it via onCancel. */
  lead?: JSX.Element
  /** Shown where the send button goes while the box is empty (the search button). Typing swaps it for send. */
  idle?: JSX.Element
}) {
  const [value, setValue] = createSignal(p.initial ?? '')
  const [sending, setSending] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [indent, setIndent] = createSignal(0)
  let box!: HTMLTextAreaElement

  createEffect(on(() => p.initial, v => setValue(v ?? ''), { defer: true }))
  createEffect(on(() => p.focusSignal, s => {
    if (s == null) return
    queueMicrotask(() => { box.focus(); box.setSelectionRange(box.value.length, box.value.length) })
  }, { defer: true }))
  // Grow to fit. Reset to `auto` first or the box can only ever get taller.
  createEffect(() => { value(); indent(); box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px` })

  // The text is indented past the token, so it runs on from it and wraps back under it, as if it were a word.
  const measure = (el: HTMLDivElement) => {
    const ro = new ResizeObserver(() => setIndent(el.offsetWidth + 6))
    ro.observe(el)
    onCleanup(() => { ro.disconnect(); setIndent(0) })
  }

  const send = async () => {
    const body = value().trim()
    if (!body || sending()) return
    setSending(true); setError(null)
    try { await p.onSubmit(body); setValue('') }
    catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    finally { setSending(false) }
  }
  const ready = () => value().trim().length > 0 && !sending()

  return (
    <div class="flex flex-col">
      <div class="flex items-end gap-2 py-2 pl-4 pr-2">
        <div class="relative min-w-0 flex-1">
          <Show when={p.lead}><div ref={measure} class="absolute left-0 top-[3px] z-10 flex">{p.lead}</div></Show>
          <textarea ref={box} rows={1} value={value()} placeholder={p.placeholder} aria-label={p.placeholder}
            onInput={e => setValue(e.currentTarget.value)}
            onKeyDown={e => {
              // Enter sends and Shift+Enter is a newline.
              if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); void send() }
              else if (e.key === 'Backspace' && p.lead && p.onCancel && !value() && e.currentTarget.selectionStart === 0) { e.preventDefault(); p.onCancel() }
              else if (e.key === 'Escape' && p.onCancel) { e.preventDefault(); e.stopPropagation(); p.onCancel() }
            }}
            style={p.lead ? { 'text-indent': `${indent()}px` } : undefined}
            class="block max-h-60 min-h-8 w-full resize-none border-0 bg-transparent py-[.3rem] text-[0.875rem] leading-relaxed text-foreground outline-none! placeholder:text-faint" />
        </div>
        <Show when={!(p.idle && !value().trim() && !sending())} fallback={p.idle}>
          <button type="button" disabled={!ready()} onClick={() => void send()} aria-label={p.submitLabel} title={`${p.submitLabel} (↵)`}
            class={cx(ICON_BTN, ready() && 'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground')}>
            <Show when={sending()} fallback={<ArrowUp class="size-[18px]" stroke-width={2} />}><LoaderCircle class="size-4 animate-spin" /></Show>
          </button>
        </Show>
      </div>
      <Show when={error()}><p class="m-0 px-4 pb-2 text-xs text-destructive">{error()}</p></Show>
    </div>
  )
}

/** One comment: who and what, and the buttons to reply (a thread's first comment) or change it (your own). */
function CommentRow(p: { comment: Comment; mine: boolean; onReply?: () => void; replying?: boolean; onEdit: () => void; editing: boolean; onDelete: () => void }) {
  return (
    <div class="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-[7.5px] py-[.55rem] text-[0.8125rem]">
      <Face name={p.comment.author} />
      <div class="min-w-0">
        <div class="flex min-w-0 items-baseline gap-2 pt-[2.5px]">
          <span class="truncate font-medium" title={p.comment.author}>{shortName(p.comment.author)}</span>
          <Show when={p.comment.editedAt}><span class="shrink-0 text-xs text-muted-foreground" title={exact(p.comment.editedAt!)}>edited</span></Show>
        </div>
        {/* A comment is typed, not marked up: the line breaks someone put in are the only structure it has. */}
        <span class="mt-[.12rem] block whitespace-pre-wrap break-words text-[0.8125rem] leading-relaxed text-muted-foreground">{p.comment.body}</span>
      </div>
      <div class="flex shrink-0 items-center -space-x-1 self-center">
        <Show when={p.onReply}>
          <button type="button" class={cx(ICON_BTN, p.replying && 'bg-selected text-primary hover:text-primary')} aria-label={p.replying ? 'Replying' : 'Reply'} aria-pressed={p.replying} title="Reply" onClick={() => p.onReply!()}>
            <Reply class="size-3.5" stroke-width={1.75} />
          </button>
        </Show>
        <Show when={p.mine}>
          <Popover trigger={(toggle, open) => (
            <button type="button" class={cx(ICON_BTN, (p.editing || open) && 'bg-selected text-primary hover:text-primary')} aria-label="Comment actions" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
              <Ellipsis class="size-3.5" stroke-width={1.75} />
            </button>
          )}>{close => <>
            <Item onClick={() => { close(); p.onEdit() }}>Edit</Item>
            <Item danger onClick={() => { close(); p.onDelete() }}>Delete</Item>
          </>}</Popover>
        </Show>
      </div>
    </div>
  )
}

/** Which slice of the feed is showing. One list either way: a lens narrows it, it does not move anything. */
type Lens = 'all' | 'comments' | 'history'
const LENSES: [Lens, string][] = [['all', 'All'], ['comments', 'Comments'], ['history', 'History']]

type Entry =
  | { kind: 'event'; at: string; id: string; who: string; what: string }
  | { kind: 'thread'; at: string; id: string; root: Comment; replies: Comment[] }

/**
 * The request's history and every thread on it, as one list. `me` is whoever is signed in: their comments get the
 * edit and delete menu. `onPost` gets a new comment (with `parentId` for a reply); `onEdit` and `onDelete` take its id.
 */
export function RequestActivity(p: {
  req: Request
  comments: Comment[]
  me: string
  onPost: (body: string, parentId: string | null) => unknown
  onEdit: (id: string, body: string) => unknown
  onDelete: (id: string) => unknown
  class?: string
}) {
  const [replyingTo, setReplyingTo] = createSignal<string | null>(null)
  const [editingId, setEditingId] = createSignal<string | null>(null)
  const [focus, setFocus] = createSignal(0)
  const [lens, setLens] = createSignal<Lens>('all')
  const [query, setQuery] = createSignal('')
  // The search shares the comment box: its button sits where send does while the box is empty, and a click grows it
  // into a search bar over the box. Closing it drops the search and the filter.
  const [searching, setSearching] = createSignal(false)
  let searchInput!: HTMLInputElement
  const openSearch = () => { setSearching(true); requestAnimationFrame(() => searchInput.focus()) }
  const closeSearch = () => { setSearching(false); setQuery(''); setLens('all') }

  /** Roots with their replies under them, oldest first inside the thread: the only order an answer makes sense in. */
  const threads = createMemo(() => p.comments.filter(c => !c.parentId).map(root => ({
    root, replies: p.comments.filter(c => c.parentId === root.id).sort((a, b) => a.at.localeCompare(b.at)),
  })))
  const replyRoot = () => threads().find(t => t.root.id === replyingTo())?.root ?? null
  const editTarget = () => p.comments.find(c => c.id === editingId()) ?? null

  /** Events and threads in one list, newest first: this feed is a history, so the top is what just happened. A thread
   *  sorts by when it was started, and a match in any reply brings the whole thread with it. */
  const feed = createMemo<Entry[]>(() => {
    const q = query().trim().toLowerCase()
    const has = (...vs: string[]) => !q || vs.some(v => v.toLowerCase().includes(q))
    const events: Entry[] = lens() === 'comments' ? [] : p.req.history
      .map((e, i) => ({ kind: 'event' as const, at: e.at, id: `e${i}`, who: e.who, what: e.what }))
      .filter(e => has(e.who, e.what))
    const shown: Entry[] = lens() === 'history' ? [] : threads()
      .filter(t => [t.root, ...t.replies].some(c => has(c.author, c.body)))
      .map(t => ({ kind: 'thread' as const, at: t.root.at, id: t.root.id, root: t.root, replies: t.replies }))
    return [...events, ...shown].sort((x, y) => y.at.localeCompare(x.at))
  })

  /** Comments count replies too: the number is how much there is to read, not how many threads. */
  const counts = (): Record<Lens, number> => ({ all: p.req.history.length + p.comments.length, comments: p.comments.length, history: p.req.history.length })

  /** Whether two neighbouring entries are both threads started in the same minute, so they share one time. */
  const sameMinute = (i: number) => {
    const a = feed()[i], b = feed()[i + 1]
    return a.kind === 'thread' && b?.kind === 'thread' && a.at.slice(0, 16) === b.at.slice(0, 16)
  }

  const startReply = (id: string) => { if (searching()) closeSearch(); setEditingId(null); setReplyingTo(id); setFocus(n => n + 1) }
  const startEdit = (id: string) => { if (searching()) closeSearch(); setReplyingTo(null); setEditingId(id); setFocus(n => n + 1) }
  const remove = async (c: Comment) => {
    if (editingId() === c.id) setEditingId(null)
    if (replyingTo() === c.id) setReplyingTo(null)
    await p.onDelete(c.id)
  }

  return (
    <section aria-label="Activity" class={cx('flex min-h-0 flex-col', p.class)}>
      {/* A hidden-scrollbar viewport that fades out at its top and bottom edges. */}
      <div class="relative min-h-0 flex-1">
        <div class="h-full overflow-y-auto overscroll-contain py-6 [mask-image:linear-gradient(to_bottom,transparent,#000_1.5rem,#000_calc(100%-1.5rem),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* gap-5, the AI chat's spacing between messages; each item's time hangs in the gap below it. */}
          <div class="flex min-h-full flex-col gap-5">
            <For each={feed()}>{(item, i) => item.kind === 'event' ? (
              <div class="group/item relative">
                <div class={cx(CARD, 'grid min-h-[60px] grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-[.65rem] border-border bg-card px-3 py-[.55rem] text-[0.8125rem]')}>
                  <Face name={item.who} />
                  <span class="min-w-0"><b class="font-medium" title={item.who}>{shortName(item.who)}</b> {asVerb(item.what)}</span>
                </div>
                <Time at={item.at} class="px-3" />
              </div>
            ) : (
              <div class="group/item relative">
                {/* Replies follow the comment they answer in the same bubble, at the same indent: the bubble is what
                    says they belong together. Your own threads are tinted. */}
                <div class={cx(CARD, 'pl-[6.5px] pr-[4px]', item.root.author === p.me ? 'border-primary/25 bg-primary/[0.07]' : 'border-border bg-card')}>
                  <For each={[item.root, ...item.replies]}>{(c, j) => (
                    <CommentRow comment={c} mine={c.author === p.me}
                      onReply={j() === 0 ? () => startReply(c.id) : undefined} replying={j() === 0 && replyingTo() === c.id}
                      onEdit={() => startEdit(c.id)} editing={editingId() === c.id} onDelete={() => void remove(c)} />
                  )}</For>
                </div>
                {/* Once for a run of threads from the same minute: only the last bubble of the run carries it. */}
                <Show when={!sameMinute(i())}><Time at={item.at} class="px-3" /></Show>
              </div>
            )}</For>
            <Show when={feed().length === 0}>
              {/* The list fills the viewport, so my-auto puts this in the middle of the column. */}
              <p class="m-0 my-auto py-4 text-center text-xs text-muted-foreground">
                {query().trim() ? 'Nothing matches that search.' : lens() === 'comments' ? 'No comments yet. Start one below.' : 'Nothing has happened to this request yet.'}
              </p>
            </Show>
          </div>
        </div>
      </div>

      {/* Starting a new thread, and searching. One box: while it is empty its button is search, and a click grows that
          button into a search bar over the box (the draft waits underneath); typing turns the button into send. */}
      <div class="relative mt-3 shrink-0">
        <div inert={searching()} class="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition-colors focus-within:border-input-hover">
          <Composer
            initial={editTarget()?.body ?? ''}
            focusSignal={focus() || undefined}
            placeholder={editTarget() ? 'Edit your comment…' : replyRoot() ? 'Leave a reply…' : 'Leave a note on this request'}
            submitLabel={editTarget() ? 'Save' : replyRoot() ? 'Reply' : 'Comment'}
            onSubmit={async body => {
              const t = editTarget()
              if (t) { await p.onEdit(t.id, body); setEditingId(null) }
              else { await p.onPost(body, replyRoot()?.id ?? null); setReplyingTo(null) }
            }}
            onCancel={editTarget() ? () => setEditingId(null) : replyRoot() ? () => setReplyingTo(null) : undefined}
            lead={editTarget() ? (
              <span class={TOKEN} title="Editing your comment: Enter saves, Esc cancels">
                <Pencil aria-hidden="true" class="size-3.5 shrink-0" stroke-width={1.75} />
                <span class="font-medium">Editing</span>
                <button type="button" onClick={() => setEditingId(null)} aria-label="Cancel edit" title="Cancel edit (Esc)" class="grid size-5 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-primary hover:bg-primary/10"><X class="size-3" /></button>
              </span>
            ) : replyRoot() ? (
              <span class={cx(TOKEN, 'max-w-44')} title={`Replying to ${replyRoot()!.author}: ${replyRoot()!.body}`}>
                <CornerDownRight aria-hidden="true" class="size-3.5 shrink-0" stroke-width={1.75} />
                <span class="truncate font-medium">{shortName(replyRoot()!.author)}</span>
                <button type="button" onClick={() => setReplyingTo(null)} aria-label="Cancel reply" title="Cancel reply (Esc)" class="grid size-5 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-primary hover:bg-primary/10"><X class="size-3" /></button>
              </span>
            ) : undefined}
            idle={<button type="button" class={ICON_BTN} onClick={openSearch} aria-label="Search activity" title="Search activity"><Search class="size-[18px]" stroke-width={1.75} /></button>}
          />
        </div>

        <div inert={!searching()}
          onMouseDown={e => { if (e.target === e.currentTarget) { e.preventDefault(); searchInput.focus() } }}
          class={cx(
            // One radius throughout, so the corners never change shape mid-grow.
            'absolute bottom-0 right-0 z-10 flex items-center gap-1.5 rounded-2xl border bg-card',
            'transition-[width,height,margin,padding,opacity,border-color] duration-300 ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:transition-none',
            searching() ? 'm-0 h-full w-full border-primary pl-3 pr-2 opacity-100 ring-3 ring-primary/15' : 'pointer-events-none mb-2 mr-2 h-8 w-8 overflow-hidden border-transparent px-0 opacity-0',
          )}>
          <div class={cx('flex min-w-0 flex-1 items-center gap-1.5 transition-opacity', searching() ? 'opacity-100 delay-150 duration-150' : 'opacity-0 duration-0')}>
            <Popover up align="start" trigger={(toggle, open) => (
              <button type="button" aria-label="Filter activity" title="Filter activity" aria-haspopup="menu" aria-expanded={open} onClick={toggle}
                class="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground">
                <ListFilter aria-hidden="true" class="size-4" stroke-width={1.75} />
              </button>
            )}>{close => (
              <For each={LENSES}>{([k, label]) => (
                <Item onClick={() => { setLens(k); close(); searchInput.focus() }} disabled={k !== 'all' && counts()[k] === 0}>
                  <span class="flex-1">{label}</span>
                  <span class="font-mono text-[0.625rem] tabular-nums text-muted-foreground">{counts()[k]}</span>
                  <Show when={lens() === k} fallback={<span class="size-3.5" />}><Check class="size-3.5" /></Show>
                </Item>
              )}</For>
            )}</Popover>
            <Show when={lens() !== 'all'}>
              <span class="inline-flex h-6 shrink-0 items-center rounded-md bg-selected text-xs text-primary">
                <span class="pl-2 pr-1 text-muted-foreground">Show</span>
                <span class="pr-1 font-medium">{lens() === 'comments' ? 'Comments' : 'History'}</span>
                <button type="button" onClick={() => setLens('all')} aria-label="Remove the Show filter" class="flex h-full cursor-pointer items-center rounded-r-md border-0 bg-transparent px-1 text-muted-foreground hover:bg-primary/10 hover:text-foreground"><X class="size-3" /></button>
              </span>
            </Show>
            <input ref={searchInput} value={query()} onInput={e => setQuery(e.currentTarget.value)}
              onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSearch() } }}
              placeholder={lens() === 'all' ? 'Search activity' : 'Search, or change the filter'} aria-label="Search activity" spellcheck={false}
              class="h-8 min-w-0 flex-1 border-0 bg-transparent text-[0.875rem] text-foreground outline-none! placeholder:text-faint" />
            <Show when={query() || lens() !== 'all'}>
              <button type="button" onClick={() => { setQuery(''); setLens('all'); searchInput.focus() }} aria-label="Clear search and filters"
                class="flex h-7 shrink-0 cursor-pointer items-center rounded-md border-0 bg-transparent px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">Clear</button>
            </Show>
          </div>
          <button type="button" class={ICON_BTN} onClick={closeSearch} aria-label="Close search (Esc)" title="Close search (Esc)"><X class="size-[18px]" stroke-width={1.75} /></button>
        </div>
      </div>
    </section>
  )
}
