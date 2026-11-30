// The Requests galleries: every component the Requests pages are built from.
//   /requests/components               — opened from the list; request parts show the first request.
//   /requests/:id/components           — opened from a request; request parts show that request.
//   …/components/<component-name>      — one component on its own, with its code and the next and previous ones.
// The front page lists the names; pointing at one previews it, clicking opens its page (../../gallery). A component's
// "See it in …" opens the page that uses it with ?show=<Name>, and that page rings it. The list and the sample data
// are in ../requests/demos.tsx.
import { createMemo, createSignal, Show } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { A, useParams } from '@solidjs/router'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import { Empty, SearchButton, buttonClass } from '@base/ui'
import { Page } from '../components/Page'
import { loaded, requests } from '../stores/requests'
import { DEMOS, GROUPS, type RequestDemo } from '../requests/demos'
import { ComponentIndex, ComponentStage, bySlug, matches, slugOf, sourceFor, titleOf, type GalleryItem } from '../../gallery'
import requestsSource from '../requests/demos.tsx?raw'
import kitSource from '../../docs/demos.tsx?raw'

export default function RequestComponents() {
  const params = useParams<{ id?: string; name?: string }>()
  const req = () => (params.id ? requests.find(r => r.id === params.id) : requests[0])
  const here = () => (params.id ? 'detail' : 'list')
  const pageHref = () => (params.id ? `/requests/${params.id}` : '/requests')
  const pageLabel = () => params.id ?? 'Requests'
  const hrefFor = (d: { name: string }) => `/app${pageHref()}/components/${slugOf(d.name)}`

  /** The page that shows it for real: this gallery's own page if it uses it, else the other one. */
  const bridge = (d: RequestDemo) => {
    if (d.on.includes(here())) return { href: `/app${pageHref()}?show=${d.name}`, label: pageLabel() }
    if (d.on.includes('detail')) { const id = req()!.id; return { href: `/app/requests/${id}?show=${d.name}`, label: id } }
    if (d.on.includes('list')) return { href: `/app/requests?show=${d.name}`, label: 'Requests' }
    return d.see && { href: `/app${d.see.href}`, label: d.see.label }
  }
  const items = createMemo<GalleryItem[]>(() => DEMOS.map(d => {
    const b = bridge(d)
    return {
      name: d.name, also: d.also, group: d.group, about: d.about, from: d.from, wide: d.wide,
      render: () => <Dynamic component={d.render} req={req()!} />,
      code: sourceFor(d.group === 'From the shared kit' ? kitSource : requestsSource, d.name)?.replace(/<\/?Bleed>/g, '').replace(/p\.req\b/g, 'request'),
      link: b && { href: b.href, title: `Open ${b.label} and point at ${d.name}`, label: <><ArrowUpRight class="size-3.5" stroke-width={1.75} />See it in {b.label}</> },
    }
  }))

  const [q, setQ] = createSignal('')
  const shown = createMemo(() => items().filter(i => matches(i, q())))
  const at = () => items().findIndex(i => i === bySlug(items(), params.name))
  const step = (i: number) => { const x = items()[i]; return x && { href: hrefFor(x), label: titleOf(x.name) } }
  const crumbs = () => [
    { label: 'Requests', href: '/requests' }, ...(params.id ? [{ label: params.id, href: pageHref() }] : []),
    ...(params.name ? [{ label: 'Components', href: `${pageHref()}/components` }, { label: at() < 0 ? params.name : titleOf(items()[at()].name) }] : [{ label: 'Components' }]),
  ]

  return (
    <Page crumbs={crumbs()} count={params.name ? undefined : shown().length}
      actions={<Show when={params.name} fallback={<>
        <SearchButton label="Filter components" value={q()} onInput={setQ} />
        <A href={pageHref()} class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />Back to {pageLabel()}</A>
      </>}>
        <A href={`${pageHref()}/components`} class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />All components</A>
      </Show>}>
      <Show when={req()} fallback={<Empty text={loaded() ? `No request ${params.id}` : 'Loading…'} />}>
        <Show when={params.name} fallback={
          <Show when={shown().length} fallback={<Empty text="No component is called that. Try “status” or “table”." />}>
            <ComponentIndex class="px-6 pt-7" items={shown()} groups={GROUPS} hrefFor={hrefFor} />
          </Show>}>
          <Show when={items()[at()]} fallback={<Empty text={`No component called ${params.name}.`}><A href={`${pageHref()}/components`} class={buttonClass('outline')}>All components</A></Empty>}>{item => (
            <ComponentStage class="h-full" item={item()} prev={step(at() - 1)} next={step(at() + 1)} />
          )}</Show>
        </Show>
      </Show>
    </Page>
  )
}
