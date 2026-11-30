// Billing SDK's Invoice History (billingsdk.com/docs/components/invoice-history), in Solid: past invoices as a table,
// each with its status and a download.
import { For, Show } from 'solid-js'
import ReceiptText from 'lucide-solid/icons/receipt-text'
import Download from 'lucide-solid/icons/download'
import { Badge, type Tone } from '../Badge'
import { Button } from '../Button'
import { EmptyRow, Table, TBody, TD, TH, THead, TR } from '../Table'
import { BillingCard } from './parts'

export type InvoiceItem = { id: string; date: string; amount: string; status: 'paid' | 'refunded' | 'open' | 'void'; invoiceUrl?: string; description?: string }
export type InvoiceHistoryProps = {
  invoices: InvoiceItem[]
  title?: string
  description?: string
  /** Called for an invoice without an `invoiceUrl` (one with a URL opens it in a new tab). */
  onDownload?: (invoiceId: string) => void
  class?: string
}

const STATUS: Record<InvoiceItem['status'], { tone: Tone; label: string }> = {
  paid: { tone: 'success', label: 'Paid' }, refunded: { tone: 'info', label: 'Refunded' }, open: { tone: 'warning', label: 'Open' }, void: { tone: 'faint', label: 'Void' },
}

export function InvoiceHistory(props: InvoiceHistoryProps) {
  const download = (i: InvoiceItem) => (i.invoiceUrl ? window.open(i.invoiceUrl, '_blank', 'noopener,noreferrer') : props.onDownload?.(i.id))
  return (
    <BillingCard class={props.class} icon={ReceiptText} title={props.title ?? 'Invoice History'} description={props.description ?? 'Your past invoices and payment receipts.'} bodyClass="px-0 pb-1">
      <Table minWidth="34rem">
        <caption class="sr-only">List of past invoices with dates, amounts, status and download actions</caption>
        <THead><tr>
          <TH style={{ width: '8rem' }}>Date</TH><TH>Description</TH><TH class="text-right" style={{ width: '6rem' }}>Amount</TH>
          <TH class="text-right" style={{ width: '6.5rem' }}>Status</TH><TH class="text-right" style={{ width: '8rem' }}>Action</TH>
        </tr></THead>
        <TBody>
          <Show when={props.invoices.length} fallback={<EmptyRow cols={5} text="No invoices yet" />}>
            <For each={props.invoices}>{i => (
              <TR>
                <TD class="text-muted-foreground">{i.date}</TD>
                <TD><span title={i.description ?? 'Invoice'}>{i.description ?? 'Invoice'}</span></TD>
                <TD class="text-right font-medium tabular-nums">{i.amount}</TD>
                <TD class="text-right"><Badge tone={STATUS[i.status].tone} class="ml-auto">{STATUS[i.status].label}</Badge></TD>
                <TD class="text-right"><Button size="sm" aria-label={`Download invoice ${i.id}`} onClick={() => download(i)}><Download class="size-3.5" stroke-width={1.75} />Download</Button></TD>
              </TR>
            )}</For>
          </Show>
        </TBody>
      </Table>
    </BillingCard>
  )
}
