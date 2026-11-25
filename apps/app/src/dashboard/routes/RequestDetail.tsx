import { For, Show } from 'solid-js'
import { useParams } from '@solidjs/router'
import { Button, Card, Empty, Eyebrow, Section, fmtDate, fmtDateTime, fmtMoney } from '@base/ui'
import { requests, loaded, update } from '../stores/requests'
import { Page } from '../components/Page'
import { PriorityText, StatusBadge } from '../components/StatusBadge'

export default function RequestDetail() {
  const params = useParams<{ id: string }>()
  const r = () => requests.find(x => x.id === params.id)
  const open = () => r() && (r()!.status === 'submitted' || r()!.status === 'pending')
  return (
    <Page crumbs={[{ label: 'Requests', href: '/requests' }, { label: params.id }]}
      actions={<Show when={r()}>
        <Show when={r()!.status === 'draft'}><Button variant="primary" onClick={() => update(params.id, 'submitted', 'Submitted for review')}>Submit</Button></Show>
        <Show when={open()}>
          <Button onClick={() => update(params.id, 'pending', 'Asked for more information')}>Request info</Button>
          <Button variant="danger" onClick={() => update(params.id, 'rejected', 'Rejected')}>Reject</Button>
          <Button variant="primary" onClick={() => update(params.id, 'approved', 'Approved')}>Approve</Button>
        </Show>
      </Show>}>
      <Show when={r()} fallback={<Empty text={loaded() ? `No request ${params.id}` : 'Loading…'} />}>{req => (
        <div class="grid lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div class="min-w-0">
            <div class="px-5 pb-2 pt-6">
              <Eyebrow>{req().id} · {req().team}</Eyebrow>
              <div class="mt-1 flex flex-wrap items-center gap-3">
                <h1 class="m-0 font-serif text-[1.75rem] font-normal leading-tight">{req().title}</h1>
                <StatusBadge status={req().status} />
              </div>
              <p class="m-0 mt-1 text-muted-foreground">{req().customer}</p>
            </div>
            <Section title="Details">
              <dl class="m-0 grid grid-cols-2 gap-x-6 gap-y-4 text-[0.8125rem] sm:grid-cols-3">
                <Item label="Amount"><span class="font-mono">{fmtMoney(req().amount)}</span></Item>
                <Item label="Priority"><PriorityText priority={req().priority} /></Item>
                <Item label="Owner">{req().owner}</Item>
                <Item label="Created">{fmtDate(req().createdAt)}</Item>
                <Item label="Due">{fmtDate(req().dueAt)}</Item>
                <Item label="Team">{req().team}</Item>
              </dl>
            </Section>
            <Section title="Notes"><p class="m-0 max-w-prose text-[0.875rem] leading-relaxed">{req().notes || '—'}</p></Section>
          </div>
          <aside class="border-border p-5 max-lg:border-t lg:border-l" aria-label="History">
            <h2 class="m-0 mb-4 font-serif text-[1.0625rem] font-normal">History</h2>
            <ol class="m-0 list-none space-y-4 p-0">
              <For each={[...req().history].reverse()}>{e => (
                <li class="relative pl-5 text-[0.8125rem]">
                  <span aria-hidden="true" class="absolute left-0 top-1.5 size-2 rounded-full bg-primary" />
                  <p class="m-0">{e.what}</p>
                  <p class="m-0 text-xs text-muted-foreground">{e.who} · {fmtDateTime(e.at)}</p>
                </li>
              )}</For>
            </ol>
          </aside>
        </div>
      )}</Show>
    </Page>
  )
}

const Item = (p: { label: string; children: any }) => (
  <div><dt class="text-xs text-muted-foreground">{p.label}</dt><dd class="m-0 mt-0.5">{p.children}</dd></div>
)
