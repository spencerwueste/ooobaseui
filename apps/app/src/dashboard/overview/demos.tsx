// Every component the Overview page is built from, with sample data, in one list. The Overview gallery
// (/overview/components) shows them all, and the Overview rings the one you came for when opened with ?show=<Name>
// (../requests/summon.ts). Shared-kit entries reuse the docs' demos (../../docs/demos.tsx) instead of copying them.
import { createSignal, Show, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { requests } from '../stores/requests'
import { RequestScorecard, ScoreDetail } from '../components/RequestScorecard'
import { NeedsAttention, OverviewStats, RecentRequests, RequestsPerWeek } from '../components/OverviewParts'
import type { ScoreSelection } from '@base/ui'
import { KIT_DEMOS } from '../../docs/demos'
import { KIT_ON_OVERVIEW } from './kit'

export type OverviewGroup = 'Overview' | 'Status map' | 'From the shared kit'
export type OverviewDemo = {
  name: string
  also?: string[]
  group: OverviewGroup
  about: string
  from: string
  wide?: boolean
  render: () => JSX.Element
}

const PARTS = 'dashboard/components/OverviewParts'
const SCORE = 'dashboard/components/RequestScorecard'

function RequestScorecardDemo() {
  const [sel, setSel] = createSignal<ScoreSelection>()
  return <RequestScorecard selected={sel()} onSelect={setSel} />
}

function ScoreDetailDemo() {
  const first = () => requests[0] && ({ row: requests[0].customer, col: requests[0].team })
  return (
    <div class="h-[32rem] overflow-hidden rounded-lg border border-border">
      <Show when={first()}>{sel => <ScoreDetail sel={sel()} />}</Show>
    </div>
  )
}

export const GROUPS: OverviewGroup[] = ['Status map', 'Overview', 'From the shared kit']

export const DEMOS: OverviewDemo[] = [
  { name: 'RequestScorecard', group: 'Status map', from: SCORE, wide: true, about: 'Every customer against every team on one page: a status and a short summary per cell, worst first.', render: RequestScorecardDemo },
  { name: 'ScoreDetail', group: 'Status map', from: SCORE, about: 'What is behind one cell, a customer or a team: the figures and the requests, most urgent first.', render: ScoreDetailDemo },

  { name: 'OverviewStats', group: 'Overview', from: PARTS, wide: true, about: 'The four figures across the top: open, overdue, approval rate, time to decide.', render: () => <OverviewStats /> },
  { name: 'RequestsPerWeek', group: 'Overview', from: PARTS, wide: true, about: 'Requests created per week, as a bar chart.', render: () => <RequestsPerWeek /> },
  { name: 'NeedsAttention', group: 'Overview', from: PARTS, about: 'Pending requests and open ones past their due date.', render: () => <NeedsAttention /> },
  { name: 'RecentRequests', group: 'Overview', from: PARTS, wide: true, about: 'The latest requests in a compact table, with a link to all of them.', render: () => <RecentRequests /> },

  ...KIT_DEMOS.filter(k => KIT_ON_OVERVIEW.includes(k.name)).map(k => ({
    name: k.name, also: k.also, group: 'From the shared kit' as const, about: k.about, from: k.from, wide: k.wide, render: () => <Dynamic component={k.render} />,
  })),
]

/** Summoning one of these on the Overview opens the detail panel first, since that is where they live. */
export const IN_PANEL = ['ScoreDetail', 'PanelSlide']
