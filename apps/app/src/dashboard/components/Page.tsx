// Page chrome: a bar straight on the paper canvas (where you are, then the page's actions), and under it one rounded
// sheet holding the work. `bare` leaves the sheet off, for pages made of their own cards.
import { For, Show, type JSX, type ParentProps } from 'solid-js'
import { A } from '@solidjs/router'
import { Count, cx } from '@base/ui'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import Menu from 'lucide-solid/icons/menu'
import { setDrawer } from './Shell'

export function Page(props: ParentProps<{ crumbs: { label: string; href?: string }[]; actions?: JSX.Element; count?: number; bare?: boolean }>) {
  return (
    <div class="flex h-full min-h-0 flex-col">
      <header class="flex h-14 shrink-0 items-center gap-2 px-3 md:pl-1 md:pr-0">
        <button type="button" class="grid size-8 place-items-center rounded-lg border border-input bg-card md:hidden" aria-label="Open navigation" onClick={() => setDrawer(true)}>
          <Menu class="size-4" stroke-width={1.75} />
        </button>
        <nav aria-label="Breadcrumb" class="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden pl-2 text-[0.875rem]">
          <For each={props.crumbs}>{(c, i) => (
            <>
              <Show when={i() > 0}><ChevronRight aria-hidden="true" stroke-width={1.75} class={cx('size-3.5 shrink-0 text-faint', i() < props.crumbs.length - 1 && 'max-sm:hidden')} /></Show>
              <Show when={c.href} fallback={<span class="min-w-0 max-w-[17.5rem] truncate font-semibold" aria-current="page">{c.label}</span>}>
                <A href={c.href!} class={cx('shrink-0 whitespace-nowrap text-muted-foreground no-underline hover:text-foreground', i() < props.crumbs.length - 1 && 'max-sm:hidden')}>{c.label}</A>
              </Show>
            </>
          )}</For>
          <Show when={props.count !== undefined}><span class="ml-1"><Count n={props.count!} /></span></Show>
        </nav>
        <div class="ml-auto flex shrink-0 items-center gap-2">{props.actions}</div>
      </header>
      <div class="min-h-0 flex-1">
        <div class={cx('h-full overflow-auto', props.bare ? 'px-3 pb-3 md:px-1' : 'bg-card md:rounded-2xl md:border md:border-border md:shadow-[0_1px_3px_rgb(0_0_0/0.04)]')}>{props.children}</div>
      </div>
    </div>
  )
}
