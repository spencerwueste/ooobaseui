import { For, Show } from 'solid-js'
import { Badge, Button, Table, TBody, TD, TH, THead } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { stats, loaded } from '../stores/requests'
import { Page } from '../components/Page'

export default function Team() {
  const members = () => stats()?.members ?? []
  return (
    <Page crumbs={[{ label: 'Team' }]} count={members().length} actions={<Button variant="primary">Invite people</Button>}>
      <Show when={loaded()} fallback={<p class="p-5 text-sm text-faint">Loading…</p>}>
        <Table minWidth="36rem">
          <THead><tr><TH>Name</TH><TH>Email</TH><TH>Team</TH><TH>Role</TH></tr></THead>
          <TBody>
            <For each={members()}>{m => (
              <tr class="border-b border-border/50">
                <TD><span class="flex items-center gap-2.5"><Avatar name={m.name} class="size-8" /><span class="truncate font-medium">{m.name}</span></span></TD>
                <TD class="text-muted-foreground">{m.email}</TD>
                <TD class="text-muted-foreground">{m.team}</TD>
                <TD><Badge tone={m.role === 'Owner' || m.role === 'Admin' ? 'info' : 'neutral'}>{m.role.toLowerCase()}</Badge></TD>
              </tr>
            )}</For>
          </TBody>
        </Table>
      </Show>
    </Page>
  )
}
