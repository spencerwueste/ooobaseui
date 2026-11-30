import { cx } from '@base/ui'
import PanelRight from 'lucide-solid/icons/panel-right'
import { activityOpen, toggleActivity } from '../stores/activityPanel'

/** The header button that opens and closes the activity column. */
export function ActivityToggle() {
  return (
    <button type="button" aria-label="Activity" aria-pressed={activityOpen()} title={activityOpen() ? 'Hide activity' : 'Show activity'} onClick={toggleActivity}
      class={cx('grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring', activityOpen() && 'bg-foreground/[0.07] text-foreground')}>
      <PanelRight class="size-4" stroke-width={1.75} />
    </button>
  )
}
