import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js'
import { Badge, type IconComponent, type Tone } from '@base/ui'
import Check from 'lucide-solid/icons/check'
import CirclePause from 'lucide-solid/icons/circle-pause'
import FilePen from 'lucide-solid/icons/file-pen'
import Send from 'lucide-solid/icons/send'
import TriangleAlert from 'lucide-solid/icons/triangle-exclamation-point'
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status } from '../../data/fake'

const TONE: Record<Status, Tone> = { draft: 'neutral', submitted: 'info', pending: 'warning', approved: 'success', rejected: 'danger' }
const ICON: Record<Status, IconComponent> = { draft: FilePen, submitted: Send, pending: CirclePause, approved: Check, rejected: TriangleAlert }

/**
 * Status chips always pair the colour with an icon and a word, never colour alone. When the status changes (Submit,
 * Approve, Reject…) the old chip lifts away and the new one pops in with a ring in its own colour (status-* in
 * global.css). The first render doesn't animate, so lists and page loads stay still.
 */
export function StatusBadge(p: { status: Status }) {
  const [prev, setPrev] = createSignal<Status>()
  let timer: ReturnType<typeof setTimeout> | undefined
  createEffect(on(() => p.status, (_now, before) => {
    if (!before) return
    setPrev(before)
    clearTimeout(timer); timer = setTimeout(() => setPrev(), 320)
  }))
  onCleanup(() => clearTimeout(timer))
  let first = true
  return (
    <span data-component="StatusBadge Badge" class="relative inline-flex">
      <Show when={prev()}>{old => (
        <span aria-hidden="true" class="status-leave pointer-events-none absolute left-0 top-0 inline-flex">
          <Badge tone={TONE[old()]} icon={ICON[old()]}>{STATUS_LABEL[old()].toLowerCase()}</Badge>
        </span>
      )}</Show>
      <Show when={p.status} keyed>{s => {
        const enter = !first; first = false
        return <Badge tone={TONE[s]} icon={ICON[s]} class={enter ? 'status-enter' : undefined}>{STATUS_LABEL[s].toLowerCase()}</Badge>
      }}</Show>
    </span>
  )
}

export const PriorityText = (p: { priority: Priority }) => (
  <span data-component="PriorityText" class={p.priority === 'urgent' ? 'font-medium text-destructive' : p.priority === 'high' ? 'text-warning' : 'text-muted-foreground'}>{PRIORITY_LABEL[p.priority]}</span>
)
