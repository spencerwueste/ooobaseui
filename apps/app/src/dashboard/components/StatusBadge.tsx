import { Badge, type IconComponent, type Tone } from '@base/ui'
import Check from 'lucide-solid/icons/check'
import CirclePause from 'lucide-solid/icons/circle-pause'
import FilePen from 'lucide-solid/icons/file-pen'
import Send from 'lucide-solid/icons/send'
import TriangleAlert from 'lucide-solid/icons/triangle-exclamation-point'
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status } from '../../data/fake'

const TONE: Record<Status, Tone> = { draft: 'neutral', submitted: 'info', pending: 'warning', approved: 'success', rejected: 'danger' }
const ICON: Record<Status, IconComponent> = { draft: FilePen, submitted: Send, pending: CirclePause, approved: Check, rejected: TriangleAlert }

/** Status chips always pair the colour with an icon and a word, never colour alone. */
export const StatusBadge = (p: { status: Status }) => <Badge tone={TONE[p.status]} icon={ICON[p.status]}>{STATUS_LABEL[p.status].toLowerCase()}</Badge>

export const PriorityText = (p: { priority: Priority }) => (
  <span class={p.priority === 'urgent' ? 'font-medium text-destructive' : p.priority === 'high' ? 'text-warning' : 'text-muted-foreground'}>{PRIORITY_LABEL[p.priority]}</span>
)
