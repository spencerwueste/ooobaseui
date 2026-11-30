import { For, Match, Show, splitProps, Switch, type JSX } from 'solid-js'
import Globe from 'lucide-solid/icons/globe'
import Image from 'lucide-solid/icons/image'
import Newspaper from 'lucide-solid/icons/newspaper'
import { cx } from '../cx'

interface SearchResultItem {
  id: string
  publishedLabel?: string
  publishedAt?: string
  meta?: string
  title: string
  type: 'images' | 'news' | 'web'
  url?: string
  image?: string
  imageAlt?: string
  source?: string
  description?: string
  icon?: JSX.Element
}

interface SearchResultsTabsProps extends JSX.HTMLAttributes<HTMLElement> {
  /** Controlled: the caller keeps the active tab and changes it in onActiveTypeChange. */
  activeType?: SearchResultItem['type']
  items: SearchResultItem[]
  onActiveTypeChange?: (type: SearchResultItem['type']) => void
  onOpen?: (id: string) => void
  query: string
  showTabs?: boolean
}

function domainOf(url?: string) {
  if (!url || !/^https?:\/\//.test(url)) return undefined
  return url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
}

function SearchResultsTabs(props: SearchResultsTabsProps) {
  const [l, rest] = splitProps(props, ['activeType', 'class', 'items', 'onActiveTypeChange', 'onOpen', 'query', 'showTabs'])
  const activeType = () => l.activeType ?? 'web'
  const visibleItems = () => l.items.filter(item => item.type === activeType())

  return (
    <section
      aria-label={`Search results for ${l.query}`}
      data-slot="search-results-tabs"
      {...rest}
      class={cx('font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', l.class)}
    >
      <Show when={l.showTabs}>
        <div class="mb-4 flex gap-5 pb-2" aria-label="Result types">
          <For each={['web', 'images', 'news'] as const}>{type => (
            <button
              type="button"
              aria-pressed={activeType() === type}
              class={cx(
                'relative inline-flex cursor-pointer items-center gap-2 bg-transparent px-0 py-2 text-sm font-[450] capitalize transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
                activeType() === type && 'text-foreground',
              )}
              onClick={() => l.onActiveTypeChange?.(type)}
            >
              <Switch fallback={<Newspaper aria-hidden="true" class="size-4" stroke-width={1.75} />}>
                <Match when={type === 'web'}><Globe aria-hidden="true" class="size-4" stroke-width={1.75} /></Match>
                <Match when={type === 'images'}><Image aria-hidden="true" class="size-4" stroke-width={1.75} /></Match>
              </Switch>
              {type}
              <span
                aria-hidden="true"
                class={cx(
                  'absolute inset-x-0 bottom-0 h-px origin-center bg-foreground transition-[scale,opacity] duration-[250ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none',
                  activeType() === type ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0',
                )}
              />
            </button>
          )}</For>
        </div>
      </Show>
      {/* Keyed on the tab so the list fades in again on every switch. */}
      <Show when={activeType()} keyed>{type => (
        <ol
          class={cx(
            'm-0 list-none p-0 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0',
            type === 'images' ? 'columns-1 gap-4 sm:columns-2 lg:columns-3' : 'flex max-w-[65ch] flex-col gap-2',
          )}
        >
          <For each={visibleItems()}>{(item, index) => (
            <Show
              when={item.type === 'images' && item.image}
              fallback={
                <li class="group relative -mx-3 rounded-[12px] p-3 transition-colors duration-150 ease-out hover:bg-foreground/4">
                  <div class="flex items-center gap-2 text-[13px] leading-5 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      class="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-foreground/6 [&_img]:size-3.5 [&_img]:object-contain [&_svg]:size-3.5"
                    >
                      {item.icon ?? <Globe stroke-width={1.75} />}
                    </span>
                    <span class="truncate">{[item.source ?? item.meta, domainOf(item.url)].filter(Boolean).join(' · ')}</span>
                  </div>
                  <h3 class="m-0 mt-1 font-sans text-base leading-6 font-medium text-foreground">
                    <Switch
                      fallback={
                        <button
                          type="button"
                          class="text-left decoration-foreground/40 underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0 after:rounded-[12px] focus-visible:after:ring-2 focus-visible:after:ring-ring"
                          onClick={() => l.onOpen?.(item.id)}
                        >
                          {item.title}
                        </button>
                      }
                    >
                      <Match when={item.type === 'news'}>{item.title}</Match>
                      <Match when={item.url}>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          class="text-inherit no-underline decoration-foreground/40 underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0 after:rounded-[12px] visited:text-foreground/70 focus-visible:after:ring-2 focus-visible:after:ring-ring"
                          onClick={() => l.onOpen?.(item.id)}
                        >
                          {item.title}
                        </a>
                      </Match>
                    </Switch>
                  </h3>
                  <Show when={item.description}>
                    <p class="m-0 mt-1.5 line-clamp-2 text-sm leading-5 text-muted-foreground">{item.description}</p>
                  </Show>
                  <Show when={item.type === 'news' && item.publishedLabel}>
                    <time datetime={item.publishedAt} class="mt-1.5 block text-[13px] leading-5 text-muted-foreground/70">{item.publishedLabel}</time>
                  </Show>
                </li>
              }
            >
              <li class="mb-5 break-inside-avoid">
                <a href={item.url} target="_blank" rel="noreferrer" onClick={() => l.onOpen?.(item.id)} class="group block text-inherit no-underline">
                  <img
                    src={item.image}
                    alt={item.imageAlt ?? item.title}
                    loading="lazy"
                    class={cx('w-full rounded-[16px] object-cover', index() % 3 === 0 ? 'aspect-[4/3]' : index() % 3 === 1 ? 'aspect-[3/4]' : 'aspect-square')}
                  />
                  <div class="pt-2">
                    <p class="m-0 truncate card-heading text-foreground group-hover:underline">{item.title}</p>
                    <div class="mt-1 flex items-center gap-1.5 text-xs leading-5">
                      <span aria-hidden="true" class="flex size-4 shrink-0 items-center justify-center">
                        {item.icon ?? <Globe class="size-4" stroke-width={1.75} />}
                      </span>
                      <span>{item.source ?? 'Unsplash'}</span>
                    </div>
                  </div>
                </a>
              </li>
            </Show>
          )}</For>
        </ol>
      )}</Show>
      <Show when={!visibleItems().length}>
        <p class="m-0 py-8 text-center text-xs leading-5">No results found.</p>
      </Show>
    </section>
  )
}

export { SearchResultsTabs }
export type { SearchResultItem, SearchResultsTabsProps }
