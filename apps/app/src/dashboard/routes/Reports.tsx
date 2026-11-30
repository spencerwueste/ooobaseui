import { createMemo, For, Show } from 'solid-js'
import { Table, TBody, TD, TH, THead, fmtMoney } from '@base/ui'
import { requests, stats, loaded } from '../stores/requests'
import { Page } from '../components/Page'
import { BarChart } from '../components/BarChart'
import { DiskIOChart } from '../components/DiskIOChart'

const weekLabel = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export default function Reports() {
  const byTeam = createMemo(() => {
    const m = new Map<string, { team: string; total: number; open: number; approved: number; rejected: number; amount: number }>()
    for (const r of requests) {
      const t = m.get(r.team) ?? { team: r.team, total: 0, open: 0, approved: 0, rejected: 0, amount: 0 }
      t.total++; t.amount += r.amount
      if (r.status === 'submitted' || r.status === 'pending') t.open++
      if (r.status === 'approved') t.approved++
      if (r.status === 'rejected') t.rejected++
      m.set(r.team, t)
    }
    return [...m.values()].sort((a, b) => b.total - a.total)
  })
  return (
    <Page crumbs={[{ label: 'Reports' }]}>
      <div class="p-5">
        <Show when={loaded()} fallback={<p class="m-0 h-60 text-sm text-faint">Loading…</p>}>
          <BarChart ask="chart:weekly" title="Requests created per week, last 12 weeks" unit="Requests" data={stats()!.weekly.map(w => ({ label: weekLabel(w.week), value: w.count }))} />
        </Show>
      </div>
      <div data-ask="chart:diskio" class="border-t border-border p-5">
        <DiskIOChart />
      </div>
      <section class="border-t border-border">
        <h2 class="m-0 px-5 pb-2 pt-4 font-serif text-[1.0625rem] font-normal">By team</h2>
          <Table minWidth="40rem">
            <THead><tr><TH>Team</TH><TH class="text-right">Requests</TH><TH class="text-right">Open</TH><TH class="text-right">Approved</TH><TH class="text-right">Rejected</TH><TH class="text-right">Total value</TH></tr></THead>
            <TBody>
              <For each={byTeam()}>{t => (
                <tr data-ask={`team:${t.team}`} class="border-b border-border/50">
                  <TD>{t.team}</TD><TD class="text-right font-mono">{t.total}</TD><TD class="text-right font-mono">{t.open}</TD>
                  <TD class="text-right font-mono">{t.approved}</TD><TD class="text-right font-mono">{t.rejected}</TD><TD class="text-right font-mono">{fmtMoney(t.amount)}</TD>
                </tr>
              )}</For>
            </TBody>
        </Table>
      </section>
    </Page>
  )
}
