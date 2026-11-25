import { createMemo, createSignal } from 'solid-js'
import { useNavigate, useSearchParams } from '@solidjs/router'
import { Button, Field, Input, Modal, SearchButton, Segmented, Textarea } from '@base/ui'
import { Select } from '@base/ui/select'
import Plus from 'lucide-solid/icons/plus'
import { requests, loaded, create } from '../stores/requests'
import { Page } from '../components/Page'
import { RequestTable } from '../components/RequestTable'
import type { Priority, Status } from '../../data/fake'

type Filter = 'all' | 'open' | Status
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'open', label: 'Open' }, { value: 'draft', label: 'Drafts' },
  { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' },
]

export default function Requests() {
  const [params, setParams] = useSearchParams<{ status?: Filter; q?: string; new?: string }>()
  const filter = () => (params.status as Filter) ?? 'all'
  const q = () => params.q ?? ''
  const rows = createMemo(() => requests.filter(r => {
    const f = filter()
    const okStatus = f === 'all' || (f === 'open' ? r.status === 'submitted' || r.status === 'pending' : r.status === f)
    const s = q().toLowerCase()
    return okStatus && (!s || `${r.id} ${r.title} ${r.customer} ${r.team} ${r.owner}`.toLowerCase().includes(s))
  }))

  return (
    <Page crumbs={[{ label: 'Requests' }]} count={rows().length}
      actions={<>
        <SearchButton label="Search requests" value={q()} onInput={v => setParams({ q: v || undefined }, { replace: true })} />
        <Button variant="primary" onClick={() => setParams({ new: '1' })}><Plus class="size-4" stroke-width={2} />New request</Button>
      </>}>
      <div class="flex flex-wrap items-center gap-3 px-4 py-3">
        <Segmented label="Filter by status" value={filter()} onChange={v => setParams({ status: v === 'all' ? undefined : v }, { replace: true })} options={FILTERS} />
      </div>
      <RequestTable rows={rows()} empty={loaded() ? 'No requests match' : 'Loading…'} />
      <NewRequest open={params.new === '1'} onClose={() => setParams({ new: undefined }, { replace: true })} />
    </Page>
  )
}

function NewRequest(props: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const [title, setTitle] = createSignal('')
  const [customer, setCustomer] = createSignal('')
  const [team, setTeam] = createSignal('Operations')
  const [priority, setPriority] = createSignal<Priority>('normal')
  const [amount, setAmount] = createSignal('')
  const [notes, setNotes] = createSignal('')
  const [tried, setTried] = createSignal(false)
  const missing = () => !title().trim() || !customer().trim()
  const submit = (e: Event) => {
    e.preventDefault()
    setTried(true)
    if (missing()) return
    const id = create({ title: title().trim(), customer: customer().trim(), team: team(), priority: priority(), amount: Number(amount()) || 0, notes: notes().trim() })
    props.onClose()
    nav(`/requests/${id}`)
  }
  return (
    <Modal open={props.open} onClose={props.onClose} title="New request"
      footer={<><Button onClick={props.onClose}>Cancel</Button><Button variant="primary" type="submit" form="new-request">Create draft</Button></>}>
      <form id="new-request" class="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Title" required class="sm:col-span-2" error={tried() && !title().trim() ? 'Give the request a title' : undefined}>
          <Input value={title()} onInput={e => setTitle(e.currentTarget.value)} placeholder="e.g. Software purchase" aria-invalid={tried() && !title().trim()} />
        </Field>
        <Field label="Customer or vendor" required error={tried() && !customer().trim() ? 'Who is this for?' : undefined}>
          <Input value={customer()} onInput={e => setCustomer(e.currentTarget.value)} aria-invalid={tried() && !customer().trim()} />
        </Field>
        <Field label="Amount (USD)"><Input type="number" min="0" step="50" value={amount()} onInput={e => setAmount(e.currentTarget.value)} /></Field>
        <Field label="Team">
          <Select value={team()} onChange={e => setTeam(e.currentTarget.value)} aria-label="Team">
            <option>Operations</option><option>Finance</option><option>Legal</option><option>IT</option><option>People</option>
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={priority()} onChange={e => setPriority(e.currentTarget.value as Priority)} aria-label="Priority">
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
          </Select>
        </Field>
        <Field label="Notes" class="sm:col-span-2"><Textarea value={notes()} onInput={e => setNotes(e.currentTarget.value)} /></Field>
      </form>
    </Modal>
  )
}
