import { createSignal, Show, splitProps, type JSX } from 'solid-js'
import Globe from 'lucide-solid/icons/globe'
import Star from 'lucide-solid/icons/star'
import { cx } from '../cx'

interface LinkPreviewProps extends JSX.HTMLAttributes<HTMLElement> {
  description?: string
  imageSrc?: string
  price?: string
  seller?: string
  rating?: number
  reviewCount?: string
  onOpen?: () => void
  siteName?: string
  title: string
  url: string
}

function LinkPreview(props: LinkPreviewProps) {
  const [l, rest] = splitProps(props, ['class', 'description', 'imageSrc', 'price', 'seller', 'rating', 'reviewCount', 'onOpen', 'siteName', 'title', 'url'])
  const [imageLoaded, setImageLoaded] = createSignal(false)
  const hostname = () => {
    try {
      return new URL(l.url).hostname.replace('www.', '')
    } catch {
      return l.url
    }
  }

  return (
    <article
      data-slot="link-preview"
      {...rest}
      class={cx('flex items-center gap-4 rounded-[16px] font-sans text-sm leading-5 font-[450] tracking-[-0.05px] text-muted-foreground sm:gap-6', l.class)}
    >
      <div class="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-muted sm:size-40">
        <Show when={l.imageSrc} fallback={<Globe class="size-6 text-muted-foreground" stroke-width={1.75} />}>
          <img
            alt=""
            class={cx('size-full object-cover transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]', !imageLoaded() && 'opacity-0')}
            height={160}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            ref={image => queueMicrotask(() => { if (image.complete && image.naturalWidth > 0) setImageLoaded(true) })}
            src={l.imageSrc}
            width={160}
          />
        </Show>
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <h3 class="m-0 card-heading leading-6 text-foreground">
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-sm text-inherit no-underline outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            onClick={event => {
              if (l.onOpen) {
                event.preventDefault()
                l.onOpen()
              }
            }}
          >
            {l.title}
          </a>
        </h3>
        <p class="m-0 text-muted-foreground">
          <Show when={l.price}>
            <span class="tabular-nums">{l.price}</span>
            <span aria-hidden="true"> · </span>
          </Show>
          {l.siteName ?? hostname()}
          {l.seller && ` – ${l.seller}`}
        </p>
        <Show when={l.rating !== undefined}>
          <p
            class="m-0 flex items-center gap-2 text-muted-foreground"
            aria-label={`${l.rating} out of 5 stars${l.reviewCount ? `, ${l.reviewCount} reviews` : ''}`}
          >
            <Star aria-hidden="true" class="size-4 shrink-0" fill="currentColor" stroke-width={1.75} />
            <span>
              {l.rating!.toFixed(1)}
              {l.reviewCount && ` (${l.reviewCount})`}
            </span>
          </p>
        </Show>
        <Show when={l.description}>
          <p class="m-0 line-clamp-2 text-xs leading-5 text-muted-foreground">{l.description}</p>
        </Show>
      </div>
    </article>
  )
}

export { LinkPreview }
export type { LinkPreviewProps }
