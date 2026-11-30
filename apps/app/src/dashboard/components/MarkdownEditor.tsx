// A Markdown box that formats as you type, the way Linear's descriptions do: there is no separate preview. Start a line
// with “# ”, “- ”, “1. ”, “[] ”, “> ” or “```” and it becomes a heading, list, to-do, quote or code block; close
// **bold**, *italic*, `code` or ~~strike~~ and it turns into that. Backspace at the start of a heading or quote turns it
// back into text. Type “@” and a combobox of people opens at the caret; picking one leaves a mention chip, saved as
// @[Their Name]. The value in and out is plain Markdown, so the notes stay a string in the store.
//
// No editor library: a contenteditable, a few input rules, and a small Markdown reader and writer for the subset above.
import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show } from 'solid-js'
import { Portal } from 'solid-js/web'
import { Avatar } from '@base/ui/avatar'
import { cx } from '@base/ui'

// ── Markdown → HTML ─────────────────────────────────────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Inline marks. Everything is escaped first, and links only keep http(s) addresses. */
const inline = (s: string) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
  .replace(/~~([^~]+)~~/g, '<s>$1</s>')
  .replace(/@\[([^\]\n]+)\]/g, '<span class="mention" data-mention="$1" contenteditable="false">@$1</span>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s"]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')

const task = (checked: boolean, text: string) =>
  `<li data-checked="${checked}"><input type="checkbox" contenteditable="false"${checked ? ' checked' : ''}>${inline(text)}</li>`

export function mdToHtml(md: string): string {
  const lines = md.replace(/\r/g, '').split('\n')
  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    let m: RegExpMatchArray | null
    const run = (re: RegExp, each: (m: RegExpMatchArray) => string) => {
      const items: string[] = []
      while (i < lines.length && (m = lines[i].match(re))) { items.push(each(m)); i++ }
      i--
      return items.join('')
    }
    if (l.startsWith('```')) {
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i])
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`)
    } else if ((m = l.match(/^(#{1,3}) (.*)$/))) out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`)
    else if (/^---+$/.test(l)) out.push('<hr>')
    else if (/^> ?/.test(l)) out.push(`<blockquote>${run(/^> ?(.*)$/, m => `<p>${inline(m[1]) || '<br>'}</p>`)}</blockquote>`)
    else if (/^[-*] \[[ x]\] /i.test(l)) out.push(`<ul data-type="task">${run(/^[-*] \[([ x])\] (.*)$/i, m => task(m[1] !== ' ', m[2]))}</ul>`)
    else if (/^[-*] /.test(l)) out.push(`<ul>${run(/^[-*] (?!\[[ x]\] )(.*)$/i, m => `<li>${inline(m[1])}</li>`)}</ul>`)
    else if (/^\d+\. /.test(l)) out.push(`<ol>${run(/^\d+\. (.*)$/, m => `<li>${inline(m[1])}</li>`)}</ol>`)
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`)
  }
  return out.join('')
}

// ── HTML → Markdown ─────────────────────────────────────────────────────────────────────────────────────────────────

const inlineMd = (n: Node): string => {
  if (n.nodeType === Node.TEXT_NODE) return (n.textContent ?? '').replace(/​/g, '').replace(/ /g, ' ')
  if (!(n instanceof HTMLElement)) return ''
  const inner = () => [...n.childNodes].map(inlineMd).join('')
  switch (n.tagName) {
    case 'STRONG': case 'B': return `**${inner()}**`
    case 'EM': case 'I': return `*${inner()}*`
    case 'CODE': return `\`${n.textContent}\``
    case 'S': case 'DEL': case 'STRIKE': return `~~${inner()}~~`
    case 'A': return `[${inner()}](${n.getAttribute('href')})`
    case 'SPAN': return n.dataset.mention ? `@[${n.dataset.mention}]` : inner()
    case 'INPUT': case 'BR': return ''
    default: return inner()
  }
}

export function htmlToMd(root: HTMLElement): string {
  const out: string[] = []
  for (const n of root.childNodes) {
    if (n.nodeType === Node.TEXT_NODE) { if (n.textContent?.trim()) out.push(inlineMd(n)); continue }
    if (!(n instanceof HTMLElement)) continue
    const t = n.tagName
    if (/^H[1-6]$/.test(t)) out.push(`${'#'.repeat(Math.min(3, Number(t[1])))} ${inlineMd(n).trim()}`)
    else if (t === 'UL' && n.dataset.type === 'task')
      n.querySelectorAll(':scope > li').forEach(li => out.push(`- [${li.querySelector('input')?.checked ? 'x' : ' '}] ${inlineMd(li).trim()}`))
    else if (t === 'UL') n.querySelectorAll(':scope > li').forEach(li => out.push(`- ${inlineMd(li).trim()}`))
    else if (t === 'OL') n.querySelectorAll(':scope > li').forEach((li, i) => out.push(`${i + 1}. ${inlineMd(li).trim()}`))
    else if (t === 'BLOCKQUOTE') { const ps = n.querySelectorAll(':scope > p, :scope > div'); (ps.length ? [...ps] : [n]).forEach(p => out.push(`> ${inlineMd(p)}`.trimEnd())) }
    else if (t === 'PRE') out.push('```', (n.textContent ?? '').replace(/\n$/, ''), '```')
    else if (t === 'HR') out.push('---')
    else out.push(inlineMd(n).trimEnd())
  }
  // Keep at most one blank line in a row, and none at the ends.
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

// ── The editor ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** The rendered look, shared by the editor and anything showing saved notes. Styles live in global.css (.md). */
export const MD_CLASS = 'md'

// Rules read the whole line up to the caret, not just the last key, so text that arrives in one go (autocomplete,
// dictation, a typed burst) still formats. The task marker comes before the bullet so “- [ ] ” isn't taken for “- ”.
const BLOCK_RULE = /^(?:(#{1,3}|[-*] \[ ?\]|[-*]|\d+\.|>|\[ ?\]) |```)/
const INLINE_RULES: [RegExp, string][] = [
  [/\*\*([^*]+)\*\*/, 'strong'],
  [/~~([^~]+)~~/, 's'],
  [/`([^`]+)`/, 'code'],
  [/(?:^|[^*])(\*([^*\s][^*]*)\*)(?!\*)/, 'em'],
]
const ZW = '​'

const caretTo = (node: Node, offset = 0) => {
  const r = document.createRange(); r.setStart(node, offset); r.collapse(true)
  const s = getSelection()!; s.removeAllRanges(); s.addRange(r)
}

/** Someone who can be @mentioned. `detail` is the grey line under the name (a team, an email). */
export type Mentionable = { name: string; detail?: string }

/** What is typed after an “@” that is open: the text node it is in, where the “@” is, and the words after it. */
type Query = { node: Text; at: number; text: string; x: number; y: number }
/** “@” at the start or after a space or bracket, then up to two words, ending at the caret. */
const MENTION = /(?:^|[\s(\u00a0\u200b])@([^\s@\u00a0]*(?:[ \u00a0][^\s@\u00a0]*)?)$/

export function MarkdownEditor(p: { value: string; onSave: (md: string) => void; placeholder?: string; class?: string; people?: Mentionable[] }) {
  let el!: HTMLDivElement
  const [empty, setEmpty] = createSignal(!p.value.trim())
  const [query, setQuery] = createSignal<Query | null>(null)
  const [active, setActive] = createSignal(0)
  const listId = `mentions-${Math.random().toString(36).slice(2, 8)}`
  const matches = createMemo(() => {
    const q = query()
    if (!q) return []
    const t = q.text.replace(/\u00a0/g, ' ').trim().toLowerCase()
    return (p.people ?? []).filter(m => !t || m.name.toLowerCase().split(' ').some(w => w.startsWith(t)) || m.name.toLowerCase().startsWith(t)).slice(0, 6)
  })
  createEffect(on(matches, () => setActive(0)))

  const load = (md: string) => { el.innerHTML = mdToHtml(md) || '<p><br></p>'; setEmpty(!md.trim()) }
  onMount(() => { document.execCommand('defaultParagraphSeparator', false, 'p'); load(p.value) })
  // A new value from outside (another request, a save elsewhere) replaces the text, unless you are typing in it.
  createEffect(on(() => p.value, v => { if (document.activeElement !== el) load(v) }, { defer: true }))

  const save = () => { const md = htmlToMd(el); if (md !== p.value.trim()) p.onSave(md) }
  /** The top-level block (p, h1, ul, …) the caret is in. */
  const blockOf = (n: Node | null) => { while (n && n.parentNode !== el) n = n.parentNode; return n as HTMLElement | null }
  const beforeCaret = (from: Node) => {
    const s = getSelection()!
    const r = document.createRange(); r.setStart(from, 0); r.setEnd(s.anchorNode!, s.anchorOffset)
    return r
  }

  const blockRule = () => {
    const s = getSelection()
    const block = blockOf(s?.anchorNode ?? null)
    if (!block || !/^(P|DIV)$/.test(block.tagName)) return false
    const m = beforeCaret(block).toString().replace(/ /g, ' ').replace(new RegExp(ZW, 'g'), '').match(BLOCK_RULE)
    if (!m) return false
    // Take the marker off the first text node, remembering where the caret was so it stays put after the move.
    const first = document.createTreeWalker(block, NodeFilter.SHOW_TEXT).nextNode() as Text | null
    if (!first) return false
    first.deleteData(0, m[0].length)
    const at = { node: s!.anchorNode!, offset: s!.anchorOffset }
    const marker = m[1] ?? '```'
    const fill = (to: HTMLElement) => { while (block.firstChild) to.appendChild(block.firstChild); if (!to.textContent) to.append(document.createElement('br')); return to }
    if (marker === '```') {
      const pre = document.createElement('pre'); const code = document.createElement('code')
      code.append((block.textContent ?? '') + '\n'); pre.append(code); block.replaceWith(pre)
      caretTo(code.firstChild!, code.textContent!.length - 1)
      return true
    }
    let target: HTMLElement
    if (marker.startsWith('#')) { target = fill(document.createElement(`h${marker.length}`)); block.replaceWith(target) }
    else if (marker === '>') { const q = document.createElement('blockquote'); target = fill(document.createElement('p')); q.append(target); block.replaceWith(q) }
    else {
      const isTask = marker.includes('[')
      const tag = /^\d/.test(marker) ? 'OL' : 'UL'
      const prev = block.previousElementSibling as HTMLElement | null
      const list = prev && prev.tagName === tag && (prev.dataset.type === 'task') === isTask ? prev : document.createElement(tag)
      if (isTask) list.dataset.type = 'task'
      target = document.createElement('li')
      if (isTask) { target.dataset.checked = 'false'; const box = document.createElement('input'); box.type = 'checkbox'; box.contentEditable = 'false'; target.append(box) }
      fill(target)
      list.append(target)
      if (list === prev) block.remove(); else block.replaceWith(list)
    }
    if (target.contains(at.node) && at.node.nodeType === Node.TEXT_NODE) caretTo(at.node, Math.min(at.offset, at.node.textContent!.length))
    else { const br = target.querySelector('br'); caretTo(target, br ? [...target.childNodes].indexOf(br) : target.childNodes.length) }
    return true
  }

  /** Turns every closed **bold**, *italic*, `code` and ~~strike~~ before the caret into its mark. */
  const inlineRule = () => {
    for (let guard = 0; guard < 20; guard++) {
      const s = getSelection()
      const node = s?.anchorNode
      if (!node || node.nodeType !== Node.TEXT_NODE || node.parentElement?.closest('code, pre, a')) return
      const text = node.textContent!
      const before = text.slice(0, s!.anchorOffset)
      let best: { start: number; whole: string; inner: string; tag: string } | undefined
      for (const [re, tag] of INLINE_RULES) {
        const m = before.match(re)
        if (!m) continue
        const whole = tag === 'em' ? m[1] : m[0]
        const start = m.index! + m[0].length - whole.length
        if (!best || start < best.start) best = { start, whole, inner: tag === 'em' ? m[2] : m[1], tag }
      }
      if (!best) return
      const tail = before.slice(best.start + best.whole.length) + text.slice(s!.anchorOffset)
      const caretInTail = s!.anchorOffset - best.start - best.whole.length
      node.textContent = text.slice(0, best.start)
      const mark = document.createElement(best.tag); mark.textContent = best.inner
      // With nothing after the mark, a zero-width space gives the caret somewhere to type that is outside it.
      const after = document.createTextNode(tail || ZW)
      ;(node as Text).after(mark, after)
      caretTo(after, tail ? caretInTail : 1)
    }
  }

  /** Enter in a to-do makes a plain new item; give every to-do its box back. */
  const boxTasks = () => el.querySelectorAll<HTMLElement>('ul[data-type="task"] > li').forEach(li => {
    if (li.querySelector(':scope > input')) return
    const box = document.createElement('input'); box.type = 'checkbox'; box.contentEditable = 'false'
    li.prepend(box); li.dataset.checked = 'false'
  })

  /** Opens, updates or closes the @ list from where the caret is now. */
  const findQuery = () => {
    const s = getSelection()
    const node = s?.anchorNode
    if (!p.people?.length || !s?.isCollapsed || !node || node.nodeType !== Node.TEXT_NODE || !el.contains(node) || node.parentElement?.closest('code, pre, a')) return setQuery(null)
    const before = node.textContent!.slice(0, s.anchorOffset)
    const m = before.match(MENTION)
    if (!m) return setQuery(null)
    const r = document.createRange(); r.setStart(node, s.anchorOffset - m[1].length - 1); r.setEnd(node, s.anchorOffset)
    const box = r.getBoundingClientRect()
    setQuery({ node: node as Text, at: s.anchorOffset - m[1].length - 1, text: m[1], x: box.left, y: box.bottom })
  }

  /** Swaps “@que” for a chip with their name, then a space, and puts the caret after it. */
  const pick = (who: Mentionable) => {
    const q = query()
    if (!q) return
    const s = getSelection()!
    const end = s.anchorNode === q.node ? s.anchorOffset : q.at + 1 + q.text.length
    const r = document.createRange(); r.setStart(q.node, q.at); r.setEnd(q.node, end); r.deleteContents()
    const chip = document.createElement('span')
    chip.className = 'mention'; chip.dataset.mention = who.name; chip.contentEditable = 'false'; chip.textContent = `@${who.name}`
    const space = document.createTextNode('\u00a0')
    r.insertNode(space); r.insertNode(chip)
    caretTo(space, 1)
    setQuery(null); setEmpty(false)
  }

  // Moving the caret with the arrows or the mouse can leave or enter an “@…”, so watch the selection while focused.
  onMount(() => {
    const sel = () => { if (document.activeElement === el) findQuery() }
    document.addEventListener('selectionchange', sel)
    onCleanup(() => document.removeEventListener('selectionchange', sel))
  })

  const onInput = (e: InputEvent) => {
    if (e.inputType === 'insertParagraph') boxTasks()
    if (e.inputType === 'insertText' || e.inputType === 'insertReplacementText') { blockRule(); inlineRule() }
    findQuery()
    setEmpty(!el.textContent?.replace(new RegExp(ZW, 'g'), '').trim() && !el.querySelector('li, hr, pre'))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // While the @ list is open it takes the arrows, Enter, Tab and Escape.
    if (query() && matches().length) {
      const n = matches().length
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active() + 1) % n); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive((active() - 1 + n) % n); return }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(matches()[active()]); return }
    }
    if (query() && e.key === 'Escape') { e.preventDefault(); setQuery(null); return }
    const s = getSelection()
    const block = blockOf(s?.anchorNode ?? null)
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); el.blur(); return }
    if (e.key === 'Escape') { load(p.value); el.blur(); return }
    if (!block || !s?.isCollapsed) return
    // Code blocks keep Enter as a new line; Enter on an empty last line leaves the block.
    if (e.key === 'Enter' && block.tagName === 'PRE' && !e.shiftKey) {
      e.preventDefault()
      const text = block.textContent ?? ''
      const atEnd = beforeCaret(block).toString().length >= text.replace(/\n$/, '').length
      if (atEnd && text.replace(/\n$/, '').endsWith('\n')) {
        block.querySelector('code')!.textContent = text.replace(/\n+$/, '')
        const para = document.createElement('p'); para.innerHTML = '<br>'; block.after(para); caretTo(para, 0)
      } else document.execCommand('insertText', false, '\n')
      return
    }
    // Backspace at the very start of a heading, quote or code block turns it back into a paragraph.
    if (e.key === 'Backspace' && /^(H1|H2|H3|BLOCKQUOTE|PRE)$/.test(block.tagName) && beforeCaret(block).toString() === '') {
      e.preventDefault()
      const para = document.createElement('p')
      const from = block.tagName === 'BLOCKQUOTE' ? (block.firstElementChild ?? block) : block.tagName === 'PRE' ? (block.querySelector('code') ?? block) : block
      while (from.firstChild) para.appendChild(from.firstChild)
      if (!para.textContent) para.innerHTML = '<br>'
      if (block.tagName === 'BLOCKQUOTE' && block.children.length > 1) block.before(para); else block.replaceWith(para)
      caretTo(para, 0)
    }
  }

  // Ticking a to-do saves straight away, like Linear.
  const onChange = (e: Event) => {
    const box = e.target as HTMLInputElement
    if (box.type !== 'checkbox') return
    box.toggleAttribute('checked', box.checked)
    ;(box.closest('li') as HTMLElement).dataset.checked = String(box.checked)
    save()
  }

  return (
    <div class={p.class}>
      <div ref={el} contentEditable role="combobox" aria-multiline="true" aria-label="Notes" spellcheck
        aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={!!query() && matches().length > 0}
        aria-controls={listId} aria-activedescendant={query() && matches().length ? `${listId}-${active()}` : undefined}
        data-placeholder={p.placeholder ?? 'Add a note…'} data-empty={empty() ? '' : undefined}
        onInput={onInput} onKeyDown={onKeyDown} onChange={onChange}
        onBlur={() => { setQuery(null); save() }}
        class={`${MD_CLASS} md-editor min-h-16 text-[0.875rem] leading-relaxed`} />
      {/* In a portal, so the page's overflow never clips it; fixed under the “@”. */}
      <Portal>
        <Show when={query() && matches().length ? query() : null}>{q => (
          <ul id={listId} role="listbox" aria-label="People"
            style={{ left: `${Math.min(q().x, innerWidth - 272)}px`, top: `${q().y + 6}px` }}
            class="fixed z-50 m-0 w-64 list-none rounded-xl border border-border bg-card p-1 shadow-[0_8px_28px_rgb(0_0_0/0.14)] animate-in fade-in-0 zoom-in-95 duration-100">
            <For each={matches()}>{(m, i) => (
              <li id={`${listId}-${i()}`} role="option" aria-selected={i() === active()}
                // mousedown, not click, and no default: the editor keeps its focus and caret.
                onMouseDown={e => { e.preventDefault(); pick(m) }} onMouseMove={() => setActive(i())}
                class={cx('flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5', i() === active() && 'bg-muted')}>
                <Avatar name={m.name} class="size-6 shrink-0" />
                <span class="min-w-0">
                  <span class="block truncate text-[0.8125rem] font-medium">{m.name}</span>
                  <Show when={m.detail}><span class="block truncate text-[0.6875rem] text-muted-foreground">{m.detail}</span></Show>
                </span>
              </li>
            )}</For>
          </ul>
        )}</Show>
      </Portal>
    </div>
  )
}

/** Saved Markdown shown formatted, read only. */
export const MarkdownView = (p: { value: string; class?: string }) => (
  // eslint-disable-next-line solid/no-innerhtml -- mdToHtml escapes every bit of text and keeps only http(s) links.
  <div class={`${MD_CLASS} text-[0.875rem] leading-relaxed ${p.class ?? ''}`} innerHTML={mdToHtml(p.value)} />
)
