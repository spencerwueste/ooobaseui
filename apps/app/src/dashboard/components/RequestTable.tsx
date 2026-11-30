import { For, Show } from 'solid-js'
import { useNavigate } from '@solidjs/router'
import { EmptyRow, IdCell, Table, TBody, TD, TH, THead, TR, fmtDate, fmtMoney } from '@base/ui'
import FileText from 'lucide-solid/icons/file-text'
import Building from 'lucide-solid/icons/building'
import Users from 'lucide-solid/icons/users'
import Gauge from 'lucide-solid/icons/gauge'
import Calendar from 'lucide-solid/icons/calendar'
import CircleDot from 'lucide-solid/icons/circle-dot'
import type { Request } from '../../data/fake'
import { PriorityText, StatusBadge } from './StatusBadge'
import { openRequest } from '../requests/transition'

/** The request list: the whole row opens the request. `compact` drops columns for a narrow card. */
export function RequestTable(props: { rows: Request[]; empty?: string; boxed?: boolean; compact?: boolean }) {
  const nav = useNavigate()
  return (
    <Table boxed={props.boxed} minWidth={props.compact ? '34rem' : '60rem'}>
      <colgroup>
        <col style={{ width: '8.5rem' }} /><col /><col style={{ width: '10rem' }} />
        <Show when={!props.compact}><col style={{ width: '7rem' }} /><col style={{ width: '6.5rem' }} /><col style={{ width: '7.5rem' }} /></Show>
        <col style={{ width: '8.5rem' }} />
      </colgroup>
      <THead><tr>
        <TH icon={FileText}>Request</TH><TH icon={Building}>Title</TH><TH icon={Users}>Team</TH>
        <Show when={!props.compact}><TH class="text-right">Amount</TH><TH icon={Gauge}>Priority</TH><TH icon={Calendar}>Due</TH></Show>
        <TH icon={CircleDot}>Status</TH>
      </tr></THead>
      <TBody>
        <For each={props.rows} fallback={<EmptyRow cols={props.compact ? 4 : 7} text={props.empty ?? 'No requests'} />}>{r => {
          // The vt-* classes mark what flies to the request page's header (requests/transition.ts, global.css).
          let title: HTMLSpanElement | undefined
          return (
          <TR ask={`request:${r.id}`} onOpen={() => openRequest(title?.closest('tr'), r.id, () => nav(`/requests/${r.id}`))}>
            <TD><span class="vt-id block"><IdCell href={`/app/requests/${r.id}`} id={r.id} /></span></TD>
            <TD>
              <span ref={title} data-request={r.id} data-ask={`title:${r.id}`} class="vt-title block truncate">{r.title}</span>
              <span class="block truncate text-[0.6875rem] text-faint">{r.customer}</span>
            </TD>
            <TD class="text-muted-foreground">{r.team}</TD>
            <Show when={!props.compact}>
              <TD class="text-right font-mono text-[0.75rem]">{fmtMoney(r.amount)}</TD>
              <TD><PriorityText priority={r.priority} /></TD>
              <TD class="text-muted-foreground">{fmtDate(r.dueAt)}</TD>
            </Show>
            <TD><span data-ask={`status:${r.id}`} class="vt-status inline-flex"><StatusBadge status={r.status} /></span></TD>
          </TR>
          )
        }}</For>
      </TBody>
    </Table>
  )
}
