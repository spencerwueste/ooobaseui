// The "New request" dialog. The Requests page creates the draft and opens it; the requests gallery opens the same
// dialog and only reports what would have been created.
import { createSignal } from 'solid-js'
import { Button, Field, Input, Modal, Textarea } from '@base/ui'
import { Select } from '@base/ui/select'
import type { Priority, Request } from '../../data/fake'

export type NewRequestInput = Pick<Request, 'title' | 'customer' | 'team' | 'amount' | 'priority' | 'notes'>

export function NewRequestDialog(props: { open: boolean; onClose: () => void; onCreate: (input: NewRequestInput) => void }) {
  const [title, setTitle] = createSignal('')
  const [customer, setCustomer] = createSignal('')
  const [team, setTeam] = createSignal('Operations')
  const [priority, setPriority] = createSignal<Priority>('normal')
  const [amount, setAmount] = createSignal('')
  const [notes, setNotes] = createSignal('')
  const [tried, setTried] = createSignal(false)
  const missing = () => !title().trim() || !customer().trim()
  const formId = `new-request-${Math.random().toString(36).slice(2, 7)}`
  const submit = (e: Event) => {
    e.preventDefault()
    setTried(true)
    if (missing()) return
    props.onClose()
    props.onCreate({ title: title().trim(), customer: customer().trim(), team: team(), priority: priority(), amount: Number(amount()) || 0, notes: notes().trim() })
  }
  return (
    <Modal open={props.open} onClose={props.onClose} title="New request"
      footer={<><Button onClick={props.onClose}>Cancel</Button><Button variant="primary" type="submit" form={formId}>Create draft</Button></>}>
      <form id={formId} data-component="NewRequestDialog Field Input Select Textarea Modal" class="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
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
