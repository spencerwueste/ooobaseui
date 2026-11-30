// The docs' live gallery: every component of both kits. Mounted by src/pages/docs/components/gallery.astro (the
// front page: names in columns, a live preview on hover) and gallery/[name].astro (one component's own page, with its
// code and the next and previous ones). The two views are ../gallery; the shared kit's demos come from ./demos.tsx,
// the billing kit's from ./billingDemos.tsx, and the chat kit's from the Assistant's own registry, so its sample data exists once.
//
// A component's page links to where it lives in the app: "See it in <page>" for the shared kit, "Test in chat" for
// the chat kit (the Assistant reads ?show=<Name> and asks for it).
import { createMemo, createSignal, For, onMount, Show, type JSX } from 'solid-js'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import { buttonClass, Count, Input } from '@base/ui'
import { KIT_DEMOS, KIT_GROUPS } from './demos'
import { GROUPS as CHAT_GROUPS } from '../dashboard/assistant/demos'
import { CHAT_ITEMS } from '../dashboard/routes/AssistantComponents'
import { ComponentIndex, ComponentStage, bySlug, matches, slugOf, sourceFor, titleOf, type GalleryItem } from '../gallery'
import kitSource from './demos.tsx?raw'
import { BILLING_DEMOS, BILLING_GROUPS } from './billingDemos'
import billingSource from './billingDemos.tsx?raw'

const fromRegistry = (demos: typeof KIT_DEMOS | typeof BILLING_DEMOS, source: string): GalleryItem[] => demos.map(d => ({
  ...d, code: sourceFor(source, d.name),
  link: d.usedIn && { href: d.usedIn.href, title: `Where the dashboard uses ${d.name}`, label: <><ArrowUpRight class="size-3.5" stroke-width={1.75} />See it in {d.usedIn.label}</> },
}))
const KIT_ITEMS = fromRegistry(KIT_DEMOS, kitSource)
const BILLING_ITEMS = fromRegistry(BILLING_DEMOS, billingSource)
const KITS: { id: string; title: string; intro: JSX.Element; groups: string[]; items: GalleryItem[] }[] = [
  { id: 'kit', title: 'Shared kit', intro: <>From <code>@base/ui</code>. Server-safe unless its import says otherwise.</>, groups: KIT_GROUPS, items: KIT_ITEMS },
  { id: 'billing', title: 'Billing kit', intro: <>From <code>@base/ui/billing</code>, client-only. Ported from Billing SDK; used by Settings › Billing and plan onboarding.</>, groups: BILLING_GROUPS, items: BILLING_ITEMS },
  { id: 'chat', title: 'Chat kit', intro: <>From <code>@base/ui/ai</code>, client-only. Each one’s page has a “Test in chat” that asks the Assistant for it.</>, groups: CHAT_GROUPS, items: CHAT_ITEMS },
]
const ALL = [...KIT_ITEMS, ...BILLING_ITEMS, ...CHAT_ITEMS]
const BASE = '/docs/components/gallery'
const hrefFor = (i: { name: string }) => `${BASE}/${slugOf(i.name)}`

export default function Gallery(props: { name?: string }) {
  return <Show when={props.name} fallback={<Front />}>{name => <One name={name()} />}</Show>
}

function Front() {
  const [q, setQ] = createSignal('')
  const shown = createMemo(() => KITS.map(k => ({ ...k, items: k.items.filter(i => matches(i, q())) })).filter(k => k.items.length))
  const count = () => shown().reduce((n, k) => n + k.items.length, 0)
  // Older links pointed at a cell on this page (#Button); each component has its own page now.
  onMount(() => { const old = bySlug(ALL, decodeURIComponent(location.hash.slice(1))); if (old) location.replace(hrefFor(old)) })
  return (
    <div>
      <div class="sticky top-0 z-40 -mx-1 mb-6 flex flex-wrap items-center gap-3 bg-card px-1 py-3">
        <Input type="search" class="w-64" placeholder="Filter by name…" aria-label="Filter components by name" value={q()} onInput={e => setQ(e.currentTarget.value)} />
        <span class="flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
          <Show when={q()} fallback={<>All components <Count n={ALL.length} /></>}>{count()} of {ALL.length}</Show>
        </span>
      </div>
      <Show when={count()} fallback={<p class="py-10 text-center text-[0.8125rem] text-faint">No component is called that. Try “table” or “tool result”.</p>}>
        <For each={shown()}>{kit => (
          <section aria-labelledby={`${kit.id}-title`} class="mb-10">
            <h2 id={`${kit.id}-title`} class="m-0 scroll-mt-20 font-serif text-[1.5rem] font-normal">{kit.title}</h2>
            <p class="m-0 mb-6 mt-1 text-[0.875rem] text-muted-foreground [&_code]:font-mono [&_code]:text-[0.8em]">{kit.intro}</p>
            <ComponentIndex class="xl:columns-3 2xl:columns-3" items={kit.items} groups={kit.groups} hrefFor={hrefFor} />
          </section>
        )}</For>
      </Show>
    </div>
  )
}

function One(props: { name: string }) {
  const at = ALL.findIndex(i => i === bySlug(ALL, props.name))
  const step = (i: number) => { const x = ALL[i]; return x && { href: hrefFor(x), label: titleOf(x.name) } }
  return (
    <div>
      <a href={BASE} class={buttonClass('ghost', 'sm', '-ml-2')}>← All components</a>
      <Show when={ALL[at]} fallback={<p class="py-10 text-[0.875rem] text-muted-foreground">No component called {props.name}.</p>}>
        <ComponentStage class="-mx-6 min-h-[70vh]" item={ALL[at]} prev={step(at - 1)} next={step(at + 1)} />
      </Show>
    </div>
  )
}
