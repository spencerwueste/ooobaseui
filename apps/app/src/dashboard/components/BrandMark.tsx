// The product's mark and logo as the organization's brand draws them (stores/identity.ts): its square logo, else a
// monogram of its name in the accent, else the kit's own mark. Every screen that shows "the product" uses these, so
// renaming it in Settings → Brand renames it everywhere.
import { Match, Show, Switch } from 'solid-js'
import { Logo, Mark, cx } from '@base/ui'
import { identity, productName, type Identity } from '../stores/identity'

/** A square mark. `class` sets its size (size-10 …); `invert` draws a monogram for a ground already in the accent. */
export function BrandMark(props: { class?: string; identity?: Identity; invert?: boolean }) {
  const id = () => props.identity ?? identity()
  return (
    <Switch fallback={<Mark class={props.class} />}>
      <Match when={id().logo && !id().logoWide}>
        <img src={id().logo!} alt="" aria-hidden="true" class={cx('shrink-0 object-contain', props.class)} />
      </Match>
      <Match when={id().name}>
        {/* Sized in container units of its own box, so it scales with whatever size class it's given. */}
        <span aria-hidden="true" class={cx('grid shrink-0 place-items-center rounded-[28%] font-semibold leading-none [container-type:size]', props.invert ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground', props.class)}>
          <span class="text-[55cqh]">{(id().name!.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()}</span>
        </span>
      </Match>
    </Switch>
  )
}

/** The mark and the name together, as the sidebar's head shows them. A wide logo (a wordmark) stands on its own. */
export function BrandLogo(props: { class?: string; identity?: Identity }) {
  const id = () => props.identity ?? identity()
  const name = () => id().name ?? productName()
  return (
    <Show when={id().logo || id().name} fallback={<Logo serif class={props.class} />}>
      <span class={cx('inline-flex min-w-0 items-center gap-2.5', props.class)}>
        <Show when={id().logo && id().logoWide} fallback={<BrandMark class="size-7" identity={id()} />}>
          <img src={id().logo!} alt={id().logoHasName ? name() : ''} class="h-7 max-w-[10rem] shrink-0 object-contain object-left" />
        </Show>
        <Show when={!(id().logo && id().logoHasName)}>
          {/* Longer names step down a size or two so they fit the sidebar's head whole, not cut off. */}
          <span class={cx('truncate font-serif leading-none tracking-[-0.01em]', name().length > 16 ? 'text-[0.9375rem]' : name().length > 11 ? 'text-[1.0625rem]' : 'text-[1.3125rem]')}>{name()}</span>
        </Show>
      </span>
    </Show>
  )
}
