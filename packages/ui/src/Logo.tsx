import { Show } from 'solid-js'
import { SITE } from '@base/config'
import { cx } from './cx'

/** The product mark: three stacked sheets on a charcoal tile. Swap the drawing here to rebrand. */
export function Mark(props: { class?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" class={cx('shrink-0', props.class)}>
      <rect width="32" height="32" rx="9" fill="#21211c" />
      <rect x="9" y="7" width="15" height="10" rx="2" fill="#7f89d6" />
      <rect x="7" y="11" width="15" height="10" rx="2" fill="#a3aef0" />
      <rect x="9" y="15" width="16" height="10" rx="2" fill="#fbfaf5" />
    </svg>
  )
}

/** Mark plus wordmark. `serif` matches the app rail; the default matches the landing nav. */
export function Logo(props: { class?: string; serif?: boolean; hideText?: boolean }) {
  return (
    <span class={cx('inline-flex items-center gap-2.5', props.class)}>
      <Mark class="size-7" />
      <Show when={!props.hideText}>
        <span class={props.serif ? 'font-serif text-[1.3125rem] leading-none tracking-[-0.01em]' : 'display text-[21px] leading-none tracking-[-0.02em]'}>
          {props.serif ? SITE.name.toLowerCase() : SITE.name}
        </span>
      </Show>
    </span>
  )
}
