import { For, Show } from 'solid-js'
import { A } from '@solidjs/router'
import { Card, Stat, buttonClass } from '@base/ui'
import { requests, stats, loaded } from '../stores/requests'
import { account } from '../auth'
import { Page } from '../components/Page'
import { RequestTable } from '../components/RequestTable'
import { StatusBadge } from '../components/StatusBadge'
import { BarChart } from '../components/BarChart'
import { TODAY } from '../../data/fake'

const weekLabel = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export default function Overview() {
  const attention = () => requests.filter(r => r.status === 'pending' || (r.status === 'submitted' && r.dueAt < TODAY.toISOString())).slice(0, 5)
  return (
    <Page bare crumbs={[{ label: 'Overview' }]}>
      <div class="mx-auto max-w-6xl space-y-5 pb-2">
        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <h1 class="m-0 font-serif text-2xl font-normal">Good morning, {(account.session().data?.user.name || 'there').split(' ')[0]}</h1>
          <A href="/requests?new=1" class={buttonClass('primary')}>New request</A>
        </div>

        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Open requests" value={loaded() ? stats()!.stats.open : '–'} href="/app/requests?status=open" />
          <Stat label="Overdue" value={loaded() ? stats()!.stats.overdue : '–'} delta={loaded() ? 'past their due date' : undefined} tone="down" href="/app/requests?status=open" />
          <Stat label="Approval rate" value={loaded() ? `${stats()!.stats.approvalRate}%` : '–'} delta="of decided requests" />
          <Stat label="Median time to decide" value={loaded() ? `${stats()!.stats.medianDays}d` : '–'} delta="last 30 days" />
        </div>

        <div class="grid gap-5 lg:grid-cols-3">
          <Card class="p-5 lg:col-span-2">
            <Show when={loaded()} fallback={<p class="m-0 h-60 text-sm text-faint">Loading…</p>}>
              <BarChart title="Requests per week" unit="Requests" data={stats()!.weekly.map(w => ({ label: weekLabel(w.week), value: w.count }))} />
            </Show>
          </Card>
          <Card class="p-5">
            <h2 class="m-0 mb-3 font-serif text-[1.0625rem] font-normal">Needs attention</h2>
            <ul class="m-0 list-none space-y-2 p-0">
              <For each={attention()} fallback={<li class="text-sm text-faint">{loaded() ? 'Nothing waiting on you.' : 'Loading…'}</li>}>{r => (
                <li class="rounded-lg border border-border p-2.5 text-[0.8125rem]">
                  <div class="flex items-center justify-between gap-2"><A class="font-mono text-xs text-primary no-underline hover:underline" href={`/requests/${r.id}`}>{r.id}</A><StatusBadge status={r.status} /></div>
                  <p class="m-0 mt-1 truncate">{r.title} · {r.customer}</p>
                  <p class="m-0 text-xs text-muted-foreground">{r.status === 'pending' ? 'Waiting on more information' : 'Past its due date'}</p>
                </li>
              )}</For>
            </ul>
          </Card>
        </div>

        <Card class="overflow-hidden">
          <div class="flex items-center justify-between px-4 pb-2 pt-4">
            <h2 class="m-0 font-serif text-[1.0625rem] font-normal">Recent requests</h2>
            <A class="text-xs text-primary" href="/requests">View all</A>
          </div>
          <RequestTable compact rows={requests.slice(0, 6)} empty={loaded() ? 'No requests yet' : 'Loading…'} />
        </Card>
      </div>
    </Page>
  )
}
