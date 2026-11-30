import { For, Show, splitProps, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import FileIcon from 'lucide-solid/icons/file'
import FileTextIcon from 'lucide-solid/icons/file-text'
import ImageIcon from 'lucide-solid/icons/image'
import RotateCcwIcon from 'lucide-solid/icons/rotate-ccw'
import XIcon from 'lucide-solid/icons/x'
import { cx } from '../cx'
import { BTN, BTN_GHOST, BTN_ICON_XS } from './PromptInputButton'

export interface AttachmentItem {
  id: string
  kind?: 'document' | 'file' | 'image' | 'pdf'
  name: string
  progress?: number
  size?: string
  status?: 'error' | 'ready' | 'uploading'
  url?: string
}

export interface AttachmentsProps extends JSX.HTMLAttributes<HTMLUListElement> {
  variant?: 'default' | 'uploading' | 'failed'
  items: AttachmentItem[]
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
}

const iconButton = cx(BTN, BTN_GHOST, BTN_ICON_XS, 'hover:text-foreground')

/** File and image attachments with upload progress, a failed state with retry, and removal. */
export function Attachments(props: AttachmentsProps) {
  const [l, rest] = splitProps(props, ['class', 'items', 'onRemove', 'onRetry', 'variant'])
  return (
    <ul aria-label="Attachments" data-slot="attachments" {...rest}
      class={cx('m-0 grid list-none gap-3 p-0 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground sm:grid-cols-2', l.class)}>
      <For each={l.items}>{item => {
        const status = () => item.status ?? (l.variant === 'failed' ? 'error' : l.variant === 'uploading' ? 'uploading' : 'ready')
        return (
          <li class="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-[16px] bg-card p-3 shadow-card transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-[0.97] starting:opacity-0 motion-reduce:starting:scale-100">
            <AttachmentPreview item={item} />
            <div class="min-w-0 flex-1">
              <p class="m-0 truncate card-heading leading-5 text-muted-foreground">{item.name}</p>
              <p class={cx('m-0 mt-0.5 text-xs leading-5 font-[450]', status() === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
                {status() === 'uploading' ? `${item.progress ?? 0}% uploaded` : status() === 'error' ? 'Upload failed' : item.size}
              </p>
            </div>
            <Show when={status() === 'error'}>
              <button type="button" aria-label={`Retry upload: ${item.name}`} class={iconButton} onClick={() => l.onRetry?.(item.id)}>
                <RotateCcwIcon stroke-width={1.75} />
              </button>
            </Show>
            <button type="button" aria-label={`Remove ${item.name}`} class={iconButton} onClick={() => l.onRemove?.(item.id)}>
              <XIcon stroke-width={1.75} />
            </button>
            <Show when={status() === 'uploading'}>
              <span class="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
                <span class="block h-full origin-left bg-foreground transition-[scale] duration-300 ease-linear" style={{ scale: `${(item.progress ?? 0) / 100} 1` }} />
              </span>
            </Show>
          </li>
        )
      }}</For>
    </ul>
  )
}

const colors = {
  image: 'bg-violet-500/10 text-violet-600',
  document: 'bg-blue-500/10 text-blue-600',
  pdf: 'bg-red-500/10 text-red-600',
  file: 'bg-amber-500/10 text-amber-700',
}

function AttachmentPreview(props: { item: AttachmentItem }) {
  const kind = () => (props.item.kind === 'pdf' || /\.pdf$/i.test(props.item.name) ? 'pdf' : (props.item.kind ?? 'file'))
  const icon = () => (kind() === 'image' ? ImageIcon : kind() === 'document' || kind() === 'pdf' ? FileTextIcon : FileIcon)
  return (
    <Show when={!(props.item.kind === 'image' && props.item.url)}
      fallback={<img alt="" class="size-10 shrink-0 rounded-md object-cover" height={40} src={props.item.url} width={40} />}>
      <span aria-hidden="true" class={cx('flex size-10 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md', colors[kind()])}>
        <Dynamic component={icon()} class="size-4" stroke-width={1.75} />
        <Show when={kind() === 'pdf'}><span class="text-[8px] leading-none font-semibold tracking-wide">PDF</span></Show>
      </span>
    </Show>
  )
}
