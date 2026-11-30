// Settings → Notifications: a grid of events against the two places a notice can go (email, the in-app inbox), with a
// switch at each crossing; above it a pause for everything, below it the digest.
import { For } from 'solid-js'
import { Button, Segmented, Switch, cx } from '@base/ui'
import { NOTIFY_GROUPS, notifications, type Channel } from '../stores/notifications'

const CHANNELS: { id: Channel; label: string }[] = [{ id: 'email', label: 'Email' }, { id: 'inApp', label: 'In-app' }]
const COLS = 'grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] items-center gap-x-2'

export function NotificationsPanel() {
  const n = notifications
  return (
    <div class="flex flex-col gap-6">
      <div class="flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-3.5">
        <div class="min-w-0 flex-1">
          <div class="text-[0.8438rem] font-medium">Pause all notifications</div>
          <div class="text-[0.75rem] text-muted-foreground">Nothing is emailed or added to your inbox until you turn this off. Your choices below are kept.</div>
        </div>
        <Switch checked={n.prefs.paused} onChange={n.setPaused} label={<span class="sr-only">Pause all notifications</span>} />
      </div>

      <For each={NOTIFY_GROUPS}>{(g, gi) => (
        <section class={cx(n.prefs.paused && 'opacity-55')}>
          <div class={cx(COLS, 'mb-2 px-5')}>
            <h3 class="m-0 text-[0.8125rem] font-medium text-muted-foreground">{g.title}</h3>
            <For each={CHANNELS}>{c => (
              // The column heads sit over the first group only; each turns its whole column on or off.
              <span class="text-center text-[0.75rem] text-muted-foreground">
                {gi() === 0 ? <button type="button" class="rounded px-1 hover:text-foreground" title={`Turn ${c.label.toLowerCase()} ${n.allOn(c.id) ? 'off' : 'on'} for everything`} onClick={() => n.setAll(c.id, !n.allOn(c.id))}>{c.label}</button> : null}
              </span>
            )}</For>
          </div>
          <div class="rounded-xl border border-border bg-card">
            <For each={g.events}>{e => (
              <div class={cx(COLS, 'border-t border-foreground/[0.05] px-5 py-3 first:border-t-0')}>
                <div class="min-w-0">
                  <div class="text-[0.8438rem] font-medium">{e.label}</div>
                  <div class="truncate text-[0.75rem] text-muted-foreground">{e.hint}</div>
                </div>
                <For each={CHANNELS}>{c => (
                  <span class="flex justify-center">
                    <Switch disabled={n.prefs.paused} checked={n.prefs.events[e.id][c.id]} onChange={on => n.set(e.id, c.id, on)} label={<span class="sr-only">{e.label}: {c.label}</span>} />
                  </span>
                )}</For>
              </div>
            )}</For>
          </div>
        </section>
      )}</For>

      <div class="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card px-5 py-3.5">
        <div class="min-w-0 flex-1">
          <div class="text-[0.8438rem] font-medium">Digest</div>
          <div class="text-[0.75rem] text-muted-foreground">One email with everything still waiting on you.</div>
        </div>
        <Segmented label="Digest" value={n.prefs.digest} onChange={n.setDigest} options={[{ value: 'off', label: 'Off' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]} />
      </div>
      <div><Button variant="ghost" size="sm" onClick={n.reset}>Reset to defaults</Button></div>
    </div>
  )
}
