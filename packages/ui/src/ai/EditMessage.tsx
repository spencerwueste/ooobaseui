import { createEffect, createSignal, createUniqueId, on, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import CheckIcon from 'lucide-solid/icons/circle-check'
import XIcon from 'lucide-solid/icons/x'
import ChevronLeftIcon from 'lucide-solid/icons/chevron-left'
import ChevronRightIcon from 'lucide-solid/icons/chevron-right'
import CopyIcon from 'lucide-solid/icons/copy'
import PenIcon from 'lucide-solid/icons/pen'
import { cx } from '../cx'
import { BTN, BTN_GHOST, BTN_ICON_XS, BTN_PRIMARY } from './PromptInputButton'

export interface EditMessageProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'onCopy'> {
  activeVersion?: number
  defaultVersions?: string[]
  draft?: string
  editing?: boolean
  onActiveVersionChange?: (index: number) => void
  onCopy?: (value: string) => void
  onDraftChange?: (value: string) => void
  onEditingChange?: (editing: boolean) => void
  onSave?: (value: string) => void
  versions?: string[]
}

function createControllable<T>(value: () => T | undefined, initial: T, onChange: (next: T) => void) {
  const [internal, setInternal] = createSignal<T>(initial)
  const current = () => {
    const v = value()
    return v === undefined ? internal() : v
  }
  const set = (next: T) => {
    if (value() === undefined) setInternal(() => next)
    onChange(next)
  }
  return [current, set] as const
}

const iconButton = cx(BTN, BTN_GHOST, BTN_ICON_XS, 'text-muted-foreground')

/** A user message with copy and edit actions, inline editing (Esc cancels, Cmd/Ctrl+Enter saves) and version switching. */
export function EditMessage(props: EditMessageProps) {
  const [l, rest] = splitProps(props, [
    'activeVersion', 'class', 'defaultVersions', 'draft', 'editing', 'onActiveVersionChange', 'onCopy', 'onDraftChange',
    'onEditingChange', 'onSave', 'versions',
  ])
  const editorId = createUniqueId()
  let editor: HTMLTextAreaElement | undefined
  let focusOnOpen = false
  const [internalVersions, setInternalVersions] = createSignal(l.defaultVersions ?? [''])
  const allVersions = () => l.versions ?? internalVersions()
  const [active, setActive] = createControllable(() => l.activeVersion, allVersions().length - 1, next => l.onActiveVersionChange?.(next))
  const [isEditing, setEditing] = createControllable(() => l.editing, false, next => l.onEditingChange?.(next))
  const [value, setValue] = createControllable(() => l.draft, '', next => l.onDraftChange?.(next))
  const [copied, setCopied] = createSignal(false)
  const index = () => Math.min(active(), allVersions().length - 1)
  const message = () => allVersions()[index()] ?? ''

  createEffect(() => {
    if (!copied()) return
    const timer = setTimeout(() => setCopied(false), 1400)
    onCleanup(() => clearTimeout(timer))
  })

  createEffect(on(isEditing, editing => {
    if (!editing || !focusOnOpen) return
    focusOnOpen = false
    editor?.focus({ preventScroll: true })
  }))

  function startEditing() {
    focusOnOpen = true
    setValue(message())
    setEditing(true)
  }

  function save() {
    const next = value().trim()
    if (!next || next === message()) return setEditing(false)
    const count = allVersions().length
    if (l.versions === undefined) setInternalVersions([...allVersions(), next])
    setActive(count)
    setEditing(false)
    l.onSave?.(next)
  }

  function copy() {
    void navigator.clipboard?.writeText(message()).catch(() => undefined)
    setCopied(true)
    l.onCopy?.(message())
  }

  return (
    <div data-editing={isEditing()} data-slot="edit-message" {...rest}
      class={cx('group/message flex w-full flex-col items-end font-sans text-sm tracking-[-0.05px]', l.class)}>
      <Show when={isEditing()} fallback={
        <div class="flex max-w-[85%] origin-bottom-right flex-col items-end duration-200 animate-in fade-in-0 zoom-in-[0.97] slide-in-from-bottom-1 motion-reduce:animate-none">
          <Show when={`${index()}-${message()}`} keyed>{_key => (
            <div class="edit-message-version w-fit rounded-[16px] bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-3.5 py-2.5 text-sm leading-6 whitespace-pre-wrap text-primary-foreground">
              {message()}
            </div>
          )}</Show>
          <div class={cx('mt-1 flex items-center gap-0.5 text-muted-foreground transition-opacity duration-150 group-focus-within/message:opacity-100 group-hover/message:opacity-100', allVersions().length > 1 ? 'opacity-100' : 'opacity-0')}>
            <Show when={allVersions().length > 1}>
              <nav aria-label="Message versions" class="mr-1 flex items-center">
                <button type="button" aria-label="Previous version" class={iconButton} disabled={index() === 0} onClick={() => setActive(index() - 1)}>
                  <ChevronLeftIcon stroke-width={1.75} />
                </button>
                <span aria-live="polite" class="min-w-8 text-center text-xs leading-5 tabular-nums">{index() + 1}/{allVersions().length}</span>
                <button type="button" aria-label="Next version" class={iconButton} disabled={index() === allVersions().length - 1} onClick={() => setActive(index() + 1)}>
                  <ChevronRightIcon stroke-width={1.75} />
                </button>
              </nav>
            </Show>
            <button type="button" aria-label={copied() ? 'Copied' : 'Copy message'} class={iconButton} onClick={copy}>
              <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 motion-reduce:*:transition-opacity">
                <CopyIcon class={cx(copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
                <CheckIcon class={cx(!copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
              </span>
            </button>
            <button type="button" aria-label="Edit message" class={iconButton} onClick={startEditing}>
              <PenIcon stroke-width={1.75} />
            </button>
          </div>
        </div>
      }>
        <section class="w-full origin-top-right rounded-[16px] border-0 bg-muted/45 p-3 duration-200 animate-in fade-in-0 zoom-in-[0.98] motion-reduce:animate-none">
          <label class="sr-only" for={editorId}>Edit message</label>
          <textarea ref={editor} id={editorId} placeholder="Edit your message…" value={value()}
            class="block min-h-20 w-full resize-none rounded-lg border-0 bg-transparent px-2 py-2 text-sm text-foreground outline-none [field-sizing:content] placeholder:text-muted-foreground"
            onInput={event => setValue(event.currentTarget.value)}
            onFocus={event => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length)}
            onKeyDown={event => {
              if (event.key === 'Escape') setEditing(false)
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) save()
            }} />
          <div class="mt-2 flex items-center justify-end gap-1.5 tracking-[-0.05px]">
            <button type="button" onClick={() => setEditing(false)}
              class={cx(BTN, BTN_GHOST, 'h-7 gap-1 rounded-full px-3 text-[0.8rem] font-medium text-muted-foreground [&_svg]:size-3.5')}>
              <XIcon stroke-width={1.75} /> Cancel
            </button>
            <button type="button" disabled={!value().trim()} onClick={save}
              class={cx(BTN, BTN_PRIMARY, 'h-7 gap-1 rounded-full px-3 text-[0.8rem] font-medium [&_svg]:size-3.5')}>
              <CheckIcon stroke-width={1.75} /> Save and send
            </button>
          </div>
        </section>
      </Show>
    </div>
  )
}
