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
import Plus from 'lucide-solid/icons/plus'
import { Brushatar, Button, Field, Input, Modal, cx } from '@base/ui'
import { account, authClient, canManage, roleLabel, slugify, type Org } from '../auth'

export function OrgSwitcher(props: { compact: boolean; onPicked?: () => void }) {
  const [open, setOpen] = createSignal(false)
  const [pointed, setPointed] = createSignal<string | null>(null)
  const [creating, setCreating] = createSignal<'org' | 'workspace' | null>(null)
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
          class={cx('flex h-14 w-full items-center gap-2.5 overflow-hidden rounded-xl text-left outline-none transition-[padding,background-color] duration-200 ease-linear hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring data-[expanded]:bg-foreground/[0.07]',
            props.compact ? 'px-0' : 'px-2')}>
          <Brushatar seed={account.activeOrgId() ?? 'x'} class="size-10" />
          <span aria-hidden={props.compact} class={cx('grid min-w-0 flex-1 leading-tight transition-opacity duration-200 ease-linear', props.compact && 'opacity-0')}>
            <span class="truncate text-[0.875rem] font-medium">{title()}</span>
            <span class="truncate text-[0.75rem] text-muted-foreground/70">{subtitle()}</span>
          </span>
          <ChevronsUpDown class={cx('ml-auto size-3.5 shrink-0 text-muted-foreground/70 transition-opacity duration-200 ease-linear', props.compact && 'opacity-0')} stroke-width={1.75} />
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content aria-label="Switch organization or workspace"
            class={cx('z-50 flex max-w-[calc(100vw-1rem)] rounded-xl bg-card p-1.5 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-100',
              'data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95',
              narrow() ? 'data-[expanded]:slide-in-from-top-2' : 'data-[expanded]:slide-in-from-left-2', 'w-[34rem]')}>
            <div class="flex min-w-0 flex-1 flex-col border-r border-border pr-1.5">
              <Heading>Organizations</Heading>
              <div class="max-h-72 overflow-y-auto overscroll-contain pr-0.5">
                <For each={orgs()} fallback={<Note>You’re in no organization yet.</Note>}>{o => (
                  <Row tile={<Brushatar seed={o.id} class="size-6" />} name={o.name} hint={`${roleLabel(o.role)} · ${plural(o.workspaces.length)}`}
                    current={o.id === account.activeOrgId()} pointed={o.id === pointedOrg()?.id} trailing="chevron" onClick={() => setPointed(o.id)} />
                )}</For>
              </div>
              <div class="mx-1 my-1 h-px bg-foreground/[0.08]" />
              <Action onClick={() => { setOpen(false); setCreating('org') }}>New organization</Action>
            </div>

            <div class="flex min-w-0 flex-1 flex-col pl-1.5">
              <Heading>Workspaces in {pointedOrg()?.name ?? '…'}</Heading>
              <div class="max-h-72 overflow-y-auto overscroll-contain pr-0.5">
                <For each={pointedOrg()?.workspaces ?? []} fallback={<Note>No workspaces you can open here.</Note>}>{w => {
                  const current = () => pointedOrg()!.id === account.activeOrgId() && w.id === account.activeTeamId()
                  return (
                    <Row tile={<Brushatar seed={w.id} palette={pointedOrg()!.id} kind="workspace" class="size-6" />} name={w.name}
                      hint={`${roleLabel(pointedOrg()!.role)}${w.isDefault ? ' · default workspace' : ''}`}
                      current={current()} trailing={current() ? 'check' : undefined} onClick={() => pick(pointedOrg()!, w)} />
                  )
                }}</For>
              </div>
              <Show when={pointedOrg()?.id === account.activeOrgId() && canManage()}>
                <div class="mx-1 my-1 h-px bg-foreground/[0.08]" />
                <Action onClick={() => { setOpen(false); setCreating('workspace') }}>New workspace</Action>
              </Show>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover>

      <CreateDialog kind={creating()} onClose={() => setCreating(null)} onDone={() => props.onPicked?.()} />
    </>
  )
}

/** One dialog for both "new organization" and "new workspace": a name, then create and switch to it. */
function CreateDialog(props: { kind: 'org' | 'workspace' | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = createSignal('')
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const close = () => { setName(''); setError(''); props.onClose() }
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (props.kind === 'org') {
        const r = await authClient.organization.create({ name: name().trim(), slug: slugify(name()) })
        if (r.error) throw new Error(r.error.message)
        await authClient.organization.setActive({ organizationId: r.data!.id })
        await account.refresh()
        const def = account.workspaces().find(w => w.organizationId === r.data!.id)
        if (def) await account.switchTo(r.data!.id, def.id)
      } else {
        const r = await authClient.organization.createTeam({ name: name().trim() })
        if (r.error) throw new Error(r.error.message)
        await account.refresh()
        await account.switchTo(account.activeOrgId()!, r.data!.id)
      }
      props.onDone(); close()
    } catch (err) {
      setError((err as Error).message || 'Couldn’t create it.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={!!props.kind} onClose={close} title={props.kind === 'org' ? 'New organization' : `New workspace in ${account.activeOrg()?.name ?? ''}`}
      footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="create-scope" disabled={busy() || !name().trim()}>Create</Button></>}>
      <form id="create-scope" onSubmit={submit} class="grid gap-3">
        <p class="m-0 text-[0.8125rem] text-muted-foreground">
          {props.kind === 'org' ? 'You’ll be its owner. It starts with one workspace named after it.' : 'You’ll be seated on it. Add people to it from Team.'}
        </p>
        <Field label="Name" required error={error() || undefined}>
          <Input value={name()} onInput={e => setName(e.currentTarget.value)} autofocus required />
        </Field>
      </form>
    </Modal>
  )
}

function Row(props: { tile: JSX.Element; name: string; hint: string; current?: boolean; pointed?: boolean; trailing?: 'chevron' | 'check'; onClick: () => void }) {
  return (
    <KButton onClick={props.onClick} data-pointed={props.pointed ? '' : undefined}
      class="group/row flex w-full items-center gap-2 rounded-md p-2 text-left outline-none transition-colors duration-150 hover:bg-accent focus-visible:bg-accent data-[pointed]:bg-accent">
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
const Action = (p: { onClick: () => void; children: JSX.Element }) => (
  <KButton onClick={p.onClick} class="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[0.8125rem] text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent">
    <Plus class="size-3.5" stroke-width={1.75} />{p.children}
  </KButton>
)
const Heading = (p: { children: JSX.Element }) => <div class="truncate px-2 pb-1 pt-1.5 text-xs text-muted-foreground">{p.children}</div>
const Note = (p: { children: JSX.Element }) => <div class="px-2 py-1.5 text-xs text-muted-foreground">{p.children}</div>
