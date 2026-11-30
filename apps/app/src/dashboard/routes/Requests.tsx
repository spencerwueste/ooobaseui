import { createMemo } from 'solid-js'
import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { Button, SearchButton, Segmented, buttonClass } from '@base/ui'
import { Pagination, clampPage } from '@base/ui/pagination'
import Blocks from 'lucide-solid/icons/blocks'
import Plus from 'lucide-solid/icons/plus'
import { requests, loaded, create } from '../stores/requests'
import { Page } from '../components/Page'
import { RequestTable } from '../components/RequestTable'
import { NewRequestDialog } from '../components/NewRequestDialog'
import { IN_DIALOG, namesOn } from '../requests/demos'
import { useSummon } from '../requests/summon'
import type { Status } from '../../data/fake'

type Filter = 'all' | 'open' | Status
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'open', label: 'Open' }, { value: 'draft', label: 'Drafts' },
  { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' },
]

const PAGE_SIZES = [10, 20, 30, 40, 50]
const DEFAULT_PAGE_SIZE = 20

export default function Requests() {
  // Paging lives in the URL as Pixposa keeps it: `page` (1-based, left out on page 1) and `perPage` (left out at the
  // default). Anything that re-slices the set (a filter, a search, a new page size) goes back to page 1.
  const [params, setParams] = useSearchParams<{ status?: Filter; q?: string; new?: string; page?: string; perPage?: string }>()
  const filter = () => (params.status as Filter) ?? 'all'
  const q = () => params.q ?? ''
  const pageSize = () => { const n = Number(params.perPage); return PAGE_SIZES.includes(n) ? n : DEFAULT_PAGE_SIZE }
  const rows = createMemo(() => requests.filter(r => {
    const f = filter()
    const okStatus = f === 'all' || (f === 'open' ? r.status === 'submitted' || r.status === 'pending' : r.status === f)
    const s = q().toLowerCase()
    return okStatus && (!s || `${r.id} ${r.title} ${r.customer} ${r.team} ${r.owner}`.toLowerCase().includes(s))
  }))
  const page = () => clampPage((Number(params.page) || 1) - 1, rows().length, pageSize())
  const visible = createMemo(() => rows().slice(page() * pageSize(), (page() + 1) * pageSize()))
  const first = () => (rows().length ? page() * pageSize() + 1 : 0)
  const last = () => Math.min(rows().length, (page() + 1) * pageSize())
  const nav = useNavigate()
  // /requests/components points at what this page uses (?show=<Name>); the form's parts live in the dialog, so open it.
  useSummon({ names: namesOn('list'), extra: name => (IN_DIALOG.includes(name) ? { new: '1' } : {}) })

  return (
    <Page crumbs={[{ label: 'Requests' }]} count={rows().length}
      actions={<>
        <span data-component="SearchButton" class="flex"><SearchButton label="Search requests" value={q()} onInput={v => setParams({ q: v || undefined, page: undefined }, { replace: true })} /></span>
        <span data-component="Segmented" class="flex"><Segmented label="Filter by status" value={filter()} onChange={v => setParams({ status: v === 'all' ? undefined : v, page: undefined }, { replace: true })} options={FILTERS} /></span>
        <A href="/requests/components" class={buttonClass('outline')} title="Every component the Requests pages are built from"><Blocks class="size-4" stroke-width={1.75} />Components</A>
        <Button data-component="Button" variant="primary" onClick={() => setParams({ new: '1' })}><Plus class="size-4" stroke-width={2} />New request</Button>
      </>}>
      {/* The rows scroll in their own area so the header above and the pager below stay put. */}
      <div class="flex h-full min-h-[24rem] flex-col">
        <div data-component="RequestTable Table EmptyRow" class="min-h-0 flex-1 overflow-y-auto border-b border-border">
          <RequestTable rows={visible()} empty={loaded() ? 'No requests match' : 'Loading…'} />
        </div>
        <div data-component="Pagination" class="shrink-0"><Pagination class="min-h-11 px-4 py-2.5"
          page={page()} pageSize={pageSize()} total={rows().length} pageSizeOptions={PAGE_SIZES}
          onPage={p => setParams({ page: p > 0 ? String(p + 1) : undefined })}
          onPageSize={n => setParams({ perPage: n === DEFAULT_PAGE_SIZE ? undefined : String(n), page: undefined }, { replace: true })}
          summary={<span>{rows().length ? `${first()}–${last()} of ${rows().length} requests` : 'No requests'}</span>} /></div>
      </div>
      <NewRequestDialog open={params.new === '1'} onClose={() => setParams({ new: undefined }, { replace: true })} onCreate={input => nav(`/requests/${create(input)}`)} />
    </Page>
  )
}
