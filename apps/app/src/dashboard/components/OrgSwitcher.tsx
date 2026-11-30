// Which organization you're working in, and which of its workspaces, shaped like Pixposa's switcher (and the provider
// portal's): organizations down the left, the workspaces you hold a seat on in the one pointed at down the right.
// Picking a workspace moves to that organization and that workspace in one step. At the foot: new organization, and
// (for an owner or admin of the active organization) new workspace.
import { createSignal, For, Show, type JSX } from 'solid-js'
import { Popover } from '@kobalte/core/popover'
import { Button as KButton } from '@kobalte/core/button'
import Check from 'lucide-solid/icons/check'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import ChevronsUpDown from 'lucide-solid/icons/chevrons-up-down'
import { Brushatar, cx } from '@base/ui'
import { account, roleLabel, type Org } from '../auth'

export function OrgSwitcher(props: { compact: boolean; clip?: boolean; onPicked?: () => void }) {
  const [open, setOpen] = createSignal(false)
  const [pointed, setPointed] = createSignal<string | null>(null)
  const narrow = () => window.innerWidth < 768

  const orgs = () => account.orgs() ?? []
  const pointedOrg = () => orgs().find(o => o.id === (open() ? pointed() : null)) ?? account.activeOrg() ?? orgs()[0]
  const plural = (n: number) => `${n} workspace${n === 1 ? '' : 's'}`

  const pick = async (o: Org, w: Org['workspaces'][number]) => {
    setOpen(false); props.onPicked?.()
    if (o.id === account.activeOrgId() && w.id === account.activeTeamId()) return
    await account.switchTo(o.id, w.id)
  }

  // As Pixposa: the workspace leads the row when the organization has more than one, with the organization's name
  // under it; with one workspace the row is the organization and your role in it.
  const showWorkspaces = () => (account.activeOrg()?.workspaces.length ?? 0) > 1
  const title = () => {
    const o = account.activeOrg()
    if (!o) return 'No organization'
    return showWorkspaces() && account.activeWorkspace() ? account.activeWorkspace()!.name : o.name
  }
  const subtitle = () => {
    const o = account.activeOrg()
    if (!o) return ''
    return showWorkspaces() && account.activeWorkspace() ? o.name : roleLabel(o.role)
  }

  return (
    <>
      <Popover open={open()} onOpenChange={o => { if (o) setPointed(account.activeOrgId()); setOpen(o) }} placement={narrow() ? 'bottom-start' : 'right-start'} gutter={narrow() ? 4 : 16}>
        <Popover.Trigger title={props.compact ? title() : undefined}
          class={cx('flex h-14 w-full items-center overflow-hidden rounded-xl text-left outline-none transition-[padding,background-color] duration-200 ease-linear hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring data-[expanded]:bg-foreground/[0.07]',
            'gap-1.5', props.compact ? 'px-0' : 'px-0.5')}>
          {/* Inset so the tile stands as big as the account card's blob at the foot of the rail, whose creature fills ~62% of the same box.
              One size in both states, so collapsing only slides it to the rail's centre and fades the name, as the logo does. */}
          <Brushatar seed={account.activeOrgId() ?? 'x'} class="size-10 shrink-0 p-1.5" />
          <span aria-hidden={props.compact} class={cx('grid min-w-0 flex-1 leading-tight transition-opacity duration-200 ease-linear', props.compact && 'opacity-0')}>
            <span class={cx('truncate text-[0.875rem] font-medium', props.clip && 'text-clip')}>{title()}</span>
            <span class={cx('truncate text-[0.75rem] text-muted-foreground/70', props.clip && 'text-clip')}>{subtitle()}</span>
          </span>
          <ChevronsUpDown class={cx('ml-auto size-3.5 shrink-0 text-muted-foreground/70 transition-opacity duration-200 ease-linear', props.compact && 'opacity-0')} stroke-width={1.75} />
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content aria-label="Switch organization or workspace"
            class={cx('z-50 flex max-w-[calc(100vw-1rem)] origin-(--kb-popover-content-transform-origin) rounded-xl bg-card p-1.5 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-100',
              'data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95',
              narrow() ? 'data-[expanded]:slide-in-from-top-2' : 'data-[expanded]:slide-in-from-left-2', 'w-[34rem]')}>
            <div class="flex min-w-0 flex-1 flex-col border-r border-border pr-1.5">
              <Heading>Organizations</Heading>
              <div class="flex max-h-72 flex-col gap-1 overflow-y-auto overscroll-contain pr-0.5">
                <For each={orgs()} fallback={<Note>You’re in no organization yet.</Note>}>{o => (
                  <Row tile={<Brushatar seed={o.id} class="size-6" />} name={o.name} hint={`${roleLabel(o.role)} · ${plural(o.workspaces.length)}`}
                    current={o.id === account.activeOrgId()} pointed={o.id === pointedOrg()?.id} trailing="chevron" onClick={() => setPointed(o.id)} />
                )}</For>
              </div>
            </div>

            <div class="flex min-w-0 flex-1 flex-col pl-1.5">
              <Heading>Workspaces in {pointedOrg()?.name ?? '…'}</Heading>
              <div class="flex max-h-72 flex-col gap-1 overflow-y-auto overscroll-contain pr-0.5">
                <For each={pointedOrg()?.workspaces ?? []} fallback={<Note>No workspaces you can open here.</Note>}>{w => {
                  const current = () => pointedOrg()!.id === account.activeOrgId() && w.id === account.activeTeamId()
                  return (
                    <Row tile={<Brushatar seed={w.id} palette={pointedOrg()!.id} kind="workspace" class="size-6" />} name={w.name}
                      hint={`${roleLabel(pointedOrg()!.role)}${w.isDefault ? ' · default workspace' : ''}`}
                      current={current()} trailing={current() ? 'check' : undefined} onClick={() => pick(pointedOrg()!, w)} />
                  )
                }}</For>
              </div>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover>
    </>
  )
}

function Row(props: { tile: JSX.Element; name: string; hint: string; current?: boolean; pointed?: boolean; trailing?: 'chevron' | 'check'; onClick: () => void }) {
  return (
    <KButton onClick={props.onClick} data-pointed={props.pointed ? '' : undefined}
      class="group/row flex w-full items-center gap-2 rounded-md p-2 text-left outline-none! focus:outline-none! focus-visible:outline-none! focus-visible:ring-0 transition-colors duration-150 hover:bg-accent focus-visible:bg-accent data-[pointed]:bg-accent">
      {props.tile}
      <span class="grid min-w-0 flex-1 leading-tight">
        <span class={cx('truncate text-sm', props.current && 'font-medium')}>{props.name}</span>
        <span class="truncate text-xs text-muted-foreground">{props.hint}</span>
      </span>
      <Show when={props.trailing === 'chevron'}>
        <ChevronRight class="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/row:translate-x-0.5 group-data-[pointed]/row:translate-x-0.5" stroke-width={1.75} />
      </Show>
      <Show when={props.trailing === 'check'}><Check class="size-4 shrink-0" stroke-width={2} /></Show>
    </KButton>
  )
}
const Heading = (p: { children: JSX.Element }) => <div class="truncate px-2 pb-1 pt-1.5 text-xs text-muted-foreground">{p.children}</div>
const Note = (p: { children: JSX.Element }) => <div class="px-2 py-1.5 text-xs text-muted-foreground">{p.children}</div>
