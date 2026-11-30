// The Overview: the figures, then what is waiting on you, then the status map (every customer against every team as a
// grid of squares, with the details of the one under the pointer beside it). Each part is its own component
// (../components/OverviewParts.tsx, RequestScorecard.tsx) and the Overview gallery lists them (/overview/components).
import { createSignal } from 'solid-js'
import { A } from '@solidjs/router'
import { buttonClass, type ScoreSelection } from '@base/ui'
import { requests } from '../stores/requests'
import { Page } from '../components/Page'
import { NeedsAttention, OverviewStats } from '../components/OverviewParts'
import { ScorecardSection } from '../components/RequestScorecard'
import { DEMOS, IN_PANEL } from '../overview/demos'
import { useSummon } from '../requests/summon'

const same = (a?: ScoreSelection, b?: ScoreSelection) => !!a && !!b && a.row === b.row && a.col === b.col

export default function Overview() {
  const [sel, setSel] = createSignal<ScoreSelection>({})
  const [open, setOpen] = createSignal(false)
  const [full, setFull] = createSignal(false)
  // Picking the same thing again closes the panel; picking another swaps its contents.
  const pick = (next: ScoreSelection) => { if (open() && same(sel(), next)) setOpen(false); else { setSel(next); setOpen(true) } }
  // "See it here" from the gallery: the panel's own parts need it open, with the first request's pair in it.
  useSummon({ names: DEMOS.map(d => d.name), extra: name => { if (IN_PANEL.includes(name) && requests[0]) { setSel({ row: requests[0].customer, col: requests[0].team }); setOpen(true) } return undefined } })

  return (
    <Page crumbs={[{ label: 'Overview' }]} actions={<A href="/overview/components" class={buttonClass('outline')}>Components</A>}>
      <div class="relative h-full overflow-hidden">
        <div class="h-full overflow-auto">
          <OverviewStats />

          {/* What you act on first, then the map of how everyone is doing. */}
          <NeedsAttention />

          <div class="pt-2"><ScorecardSection selected={open() ? sel() : null} onSelect={pick} open={open()} sel={sel()} onClose={() => setOpen(false)} full={full()} onFull={setFull} /></div>
        </div>
      </div>
    </Page>
  )
}
