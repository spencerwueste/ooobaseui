// The Overview gallery: every component the Overview page is built from.
//   /overview/components                — the names; pointing at one previews it, clicking opens its page (../../gallery).
//   /overview/components/<name>         — one component on its own, with its code and the next and previous ones.
// A component's "See it in Overview" opens the page with ?show=<Name> and the page rings it. The list and the sample
// data are in ../overview/demos.tsx.
import { createMemo, createSignal, Show } from 'solid-js'
import { A, useParams } from '@solidjs/router'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import { Empty, SearchButton, buttonClass } from '@base/ui'
import { Page } from '../components/Page'
import { DEMOS, GROUPS } from '../overview/demos'
import { ComponentIndex, ComponentStage, bySlug, matches, slugOf, sourceFor, titleOf, type GalleryItem } from '../../gallery'
import overviewSource from '../overview/demos.tsx?raw'
import kitSource from '../../docs/demos.tsx?raw'

const hrefFor = (d: { name: string }) => `/app/overview/components/${slugOf(d.name)}`
const items: GalleryItem[] = DEMOS.map(d => ({
  name: d.name, also: d.also, group: d.group, about: d.about, from: d.from, wide: d.wide, render: d.render,
  code: sourceFor(d.group === 'From the shared kit' ? kitSource : overviewSource, d.name),
  link: { href: `/app?show=${d.name}`, title: `Open the Overview and point at ${d.name}`, label: <><ArrowUpRight class="size-3.5" stroke-width={1.75} />See it in Overview</> },
}))

export default function OverviewComponents() {
  const params = useParams<{ name?: string }>()
  const [q, setQ] = createSignal('')
  const shown = createMemo(() => items.filter(i => matches(i, q())))
  const at = () => items.findIndex(i => i === bySlug(items, params.name))
  const step = (i: number) => { const x = items[i]; return x && { href: hrefFor(x), label: titleOf(x.name) } }
  const crumbs = () => [
    { label: 'Overview', href: '/' },
    ...(params.name ? [{ label: 'Components', href: '/overview/components' }, { label: at() < 0 ? params.name : titleOf(items[at()].name) }] : [{ label: 'Components' }]),
  ]
  return (
    <Page crumbs={crumbs()} count={params.name ? undefined : shown().length}
      actions={<Show when={params.name} fallback={<>
        <SearchButton label="Filter components" value={q()} onInput={setQ} />
        <A href="/" class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />Back to Overview</A>
      </>}>
        <A href="/overview/components" class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />All components</A>
      </Show>}>
      <Show when={params.name} fallback={
        <Show when={shown().length} fallback={<Empty text="No component is called that. Try “status” or “stat”." />}>
          <ComponentIndex class="px-6 pt-7" items={shown()} groups={GROUPS} hrefFor={hrefFor} />
        </Show>}>
        <Show when={items[at()]} fallback={<Empty text={`No component called ${params.name}.`}><A href="/overview/components" class={buttonClass('outline')}>All components</A></Empty>}>{item => (
          <ComponentStage class="h-full" item={item()} prev={step(at() - 1)} next={step(at() + 1)} />
        )}</Show>
      </Show>
    </Page>
  )
}
