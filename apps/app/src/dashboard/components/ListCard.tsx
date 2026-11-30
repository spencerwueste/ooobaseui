// The list card Pixposa draws its API keys and its people in: rows on a card with a hairline between them, actions
// that fade in on hover, a copy button whose icon turns into a green check, and a masked secret that can be revealed
// for ten seconds. Shared by the People, Developers and Connections pages.
import { Show, createEffect, createSignal, onCleanup, type JSX, type ParentProps } from 'solid-js'
import Copy from 'lucide-solid/icons/copy'
import Check from 'lucide-solid/icons/check'
import Eye from 'lucide-solid/icons/eye'
import EyeOff from 'lucide-solid/icons/eye-off'
import Ellipsis from 'lucide-solid/icons/ellipsis'
import { Button, Input, Modal, cx } from '@base/ui'
import { Avatar } from '@base/ui/avatar'

export const CARD = 'overflow-hidden rounded-2xl border border-border bg-card text-sm shadow-[0_1px_2px_rgb(0_0_0/0.03)]'
/** A row with a hairline under it, inset 20px from both edges. */
export const HAIRLINE = "relative after:absolute after:right-5 after:bottom-0 after:left-5 after:border-b after:border-foreground/[0.07] after:content-[''] last:after:hidden"
export const ROW = cx(HAIRLINE, 'group flex min-h-16 items-center gap-3 px-5 py-3')
export const ROW_LABEL = 'truncate text-[0.8438rem] font-medium text-foreground'
export const ROW_SUB = 'truncate text-[0.75rem] text-muted-foreground'
/** An action that stays out of the way until its row is hovered or focused (always shown on touch screens). */
export const ACTION = 'grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 transition-[opacity,background-color] duration-150 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100'
export const MASK = '••••••••••••'

/** The card's head: an icon, a title, a quiet count, and the card's one action. */
export function ListHead(props: { icon: (p: { class?: string; 'stroke-width'?: number }) => JSX.Element; title: string; aside?: string; action?: JSX.Element }) {
  return (
    <header class={cx(HAIRLINE, 'flex min-h-14 items-center gap-2 px-5 py-3 last:after:block')}>
      <props.icon class="size-4 text-muted-foreground" stroke-width={1.75} />
      <h2 class="m-0 text-[0.875rem] font-medium">{props.title}</h2>
      <Show when={props.aside}><span class="ml-auto text-[0.8125rem] tabular-nums text-faint">{props.aside}</span></Show>
      <Show when={props.action}><div class={props.aside ? undefined : 'ml-auto'}>{props.action}</div></Show>
    </header>
  )
}
export const ListEmpty = (p: ParentProps) => <p class="m-0 px-5 py-8 text-center text-[0.8125rem] text-muted-foreground">{p.children}</p>

/** Which id was just copied (for 1.5 s), and the copy itself. */
export function useCopied() {
  const [copied, setCopied] = createSignal<string | null>(null)
  let t: number | undefined
  onCleanup(() => clearTimeout(t))
  const copy = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {})
    setCopied(id); clearTimeout(t); t = window.setTimeout(() => setCopied(null), 1500)
  }
  return [copied, copy] as const
}
const SWAP = 'grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150'
export const CopyIcon = (p: { copied: boolean }) => (
  <span class={SWAP}><Copy class={cx('size-4', p.copied && 'scale-75 opacity-0')} /><Check class={cx('size-4 text-success', !p.copied && 'scale-75 opacity-0')} /></span>
)

/** A secret, masked to its last 4 characters, with reveal (masks again after 10 s) and copy. */
export function CopyField(props: { value: string; label: string; plain?: boolean; class?: string }) {
  const [revealed, setRevealed] = createSignal(!!props.plain)
  const [copied, copy] = useCopied()
  createEffect(() => { if (!revealed() || props.plain) return; const t = setTimeout(() => setRevealed(false), 10000); onCleanup(() => clearTimeout(t)) })
  return (
    <div class={cx('flex min-w-0 items-center gap-0.5 rounded-xl bg-foreground/[0.04] py-1.5 pl-3 pr-1.5', props.class)}>
      <p class="m-0 min-w-0 flex-1 truncate font-mono text-[0.8125rem]">{revealed() ? props.value : MASK + props.value.slice(-4)}</p>
      <Show when={!props.plain}>
        <button type="button" class={cx(ACTION, 'opacity-100')} aria-label={revealed() ? `Hide ${props.label}` : `Reveal ${props.label}`} onClick={() => setRevealed(r => !r)}>
          <span class={SWAP}><Eye class={cx('size-4', revealed() && 'scale-75 opacity-0')} /><EyeOff class={cx('size-4', !revealed() && 'scale-75 opacity-0')} /></span>
        </button>
      </Show>
      <button type="button" class={cx(ACTION, 'opacity-100')} aria-label={copied() ? 'Copied' : `Copy ${props.label}`} onClick={() => copy('v', props.value)}><CopyIcon copied={copied() === 'v'} /></button>
    </div>
  )
}

/** The three dots at the end of a row. */
export function RowMenu(props: ParentProps<{ label: string }>) {
  const [open, setOpen] = createSignal(false)
  let root!: HTMLDivElement
  const away = (e: MouseEvent) => { if (!root.contains(e.target as Node)) setOpen(false) }
  document.addEventListener('mousedown', away)
  onCleanup(() => document.removeEventListener('mousedown', away))
  return (
    <div class="relative shrink-0" ref={root} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <button type="button" class={cx(ACTION, open() && 'bg-foreground/[0.06] opacity-100')} aria-haspopup="menu" aria-expanded={open()} aria-label={props.label} title="Actions" onClick={() => setOpen(!open())}><Ellipsis class="size-4" /></button>
      <Show when={open()}>
        <div role="menu" class="absolute right-0 z-30 mt-1 min-w-48 rounded-xl border border-border bg-card p-1 shadow-lg duration-100 animate-in fade-in-0 zoom-in-95" onClick={() => setOpen(false)}>{props.children}</div>
      </Show>
    </div>
  )
}

/** Asking before something goes, in place of the browser's own popup. `avatarOf` shows whose picture above the
 *  words; `typeToConfirm` keeps the button off until that exact text is typed. */
export function ConfirmDialog(props: { open: boolean; onClose: () => void; title: string; description: JSX.Element; confirmLabel: string; onConfirm: () => void; avatarOf?: string; typeToConfirm?: string }) {
  const [typed, setTyped] = createSignal('')
  createEffect(() => { if (!props.open) setTyped('') })
  const blocked = () => props.typeToConfirm !== undefined && typed().trim() !== props.typeToConfirm
  return (
    <Modal open={props.open} onClose={props.onClose} title={props.title}
      footer={<><Button variant="ghost" onClick={props.onClose}>Cancel</Button><Button variant="danger" disabled={blocked()} onClick={() => { props.onClose(); props.onConfirm() }}>{props.confirmLabel}</Button></>}>
      <div class="flex items-start gap-3">
        <Show when={props.avatarOf}><Avatar name={props.avatarOf!} class="size-12 shrink-0" /></Show>
        <p class="m-0 text-[0.8438rem] text-muted-foreground">{props.description}</p>
      </div>
      <Show when={props.typeToConfirm !== undefined}>
        <label class="mt-4 block text-xs text-muted-foreground">Type <span class="font-semibold text-foreground">{props.typeToConfirm}</span> to confirm
          <Input class="mt-1 w-full" value={typed()} onInput={e => setTyped(e.currentTarget.value)} placeholder={props.typeToConfirm} autocomplete="off" />
        </label>
      </Show>
    </Modal>
  )
}

/** The column a settings-like page lays its cards out in, on the page's sheet. */
export const PageColumn = (p: ParentProps<{ blurb?: string; wide?: boolean }>) => (
  <div class={cx('mx-auto flex flex-col gap-6 px-5 py-6', p.wide ? 'max-w-5xl' : 'max-w-3xl')}>
    <Show when={p.blurb}><p class="m-0 text-[0.8438rem] text-muted-foreground">{p.blurb}</p></Show>
    {p.children}
  </div>
)
