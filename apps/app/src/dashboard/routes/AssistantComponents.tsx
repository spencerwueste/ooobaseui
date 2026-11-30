// Every component of the chat kit, so people know what is there.
//   /assistant/components                    — the names, in columns by group; pointing at one previews it.
//   /assistant/components/<component-name>   — that component on its own, with its code and the next and previous.
// A component's "Test in chat" opens the Assistant and asks for it by name (/assistant?show=<Name>). The list and the
// sample data are in ../assistant/demos.tsx; the two views are ../../gallery.
import { createMemo, createSignal, Show } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { A, useParams } from '@solidjs/router'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import MessageSquare from 'lucide-solid/icons/message-square'
import { Empty, SearchButton, buttonClass } from '@base/ui'
import { Page } from '../components/Page'
import { DEMOS, GROUPS, promptFor } from '../assistant/demos'
import { ComponentIndex, ComponentStage, bySlug, matches, slugOf, sourceFor, titleOf, type GalleryItem } from '../../gallery'
import source from '../assistant/demos.tsx?raw'

export const CHAT_ITEMS: GalleryItem[] = DEMOS.map(d => ({
  name: d.name, group: d.group, about: d.about, wide: d.wide, from: '@base/ui/ai',
  render: () => <Dynamic component={d.render} />, code: sourceFor(source, d.name),
  link: { href: `/app/assistant?show=${d.name}`, title: `Sends “${promptFor(d.name)}”`, label: <><MessageSquare class="size-3.5" stroke-width={1.75} />Test in chat</> },
}))
const hrefFor = (i: { name: string }) => `/app/assistant/components/${slugOf(i.name)}`

export default function AssistantComponents() {
  const params = useParams<{ name?: string }>()
  const [q, setQ] = createSignal('')
  const shown = createMemo(() => CHAT_ITEMS.filter(i => matches(i, q())))
  const at = () => CHAT_ITEMS.findIndex(i => i === bySlug(CHAT_ITEMS, params.name))
  const step = (i: number) => { const x = CHAT_ITEMS[i]; return x && { href: hrefFor(x), label: titleOf(x.name) } }
  return (
    <Page count={params.name ? undefined : shown().length}
      crumbs={[{ label: 'Assistant', href: '/assistant' }, ...(params.name ? [{ label: 'Components', href: '/assistant/components' }, { label: at() < 0 ? params.name : titleOf(CHAT_ITEMS[at()].name) }] : [{ label: 'Components' }])]}
      actions={<Show when={params.name} fallback={<>
        <SearchButton label="Filter components" value={q()} onInput={setQ} />
        <A href="/assistant" class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />Back to chat</A>
      </>}>
        <A href="/assistant/components" class={buttonClass('outline')}><ArrowLeft class="size-4" stroke-width={1.75} />All components</A>
      </Show>}>
      <Show when={params.name} fallback={
        <Show when={shown().length} fallback={<Empty text="No component is called that. Try “tool result” or “todo”." />}>
          <ComponentIndex class="px-6 pt-7" items={shown()} groups={GROUPS} hrefFor={hrefFor} />
        </Show>}>
        <Show when={CHAT_ITEMS[at()]} fallback={<Empty text={`No component called ${params.name}.`}><A href="/assistant/components" class={buttonClass('outline')}>All components</A></Empty>}>{item => (
          <ComponentStage class="h-full" item={item()} prev={step(at() - 1)} next={step(at() + 1)} />
        )}</Show>
      </Show>
    </Page>
  )
}
