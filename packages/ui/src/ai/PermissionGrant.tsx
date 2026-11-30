import { For, Show, splitProps, type JSX } from 'solid-js'
import Clock from 'lucide-solid/icons/clock'
import KeyRound from 'lucide-solid/icons/key-round'
import X from 'lucide-solid/icons/x'
import { cx } from '../cx'

interface PermissionGrantProps extends JSX.HTMLAttributes<HTMLElement> {
  capability: string
  description: string
  duration?: string
  onDeny?: () => void
  onGrant?: () => void
  restrictions?: JSX.Element[]
  scope: JSX.Element[]
}

const itemClass =
  'flex items-start gap-2.5 text-sm leading-5 text-foreground/80 [&_code]:rounded-[5px] [&_code]:bg-foreground/8 [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-[13px]'

function PermissionGroup(props: { allowed: boolean; items: JSX.Element[]; label: string }) {
  return (
    <div>
      <p class="m-0 mb-2 text-[13px] leading-5 font-medium text-muted-foreground">{props.label}</p>
      <ul class="m-0 list-none space-y-2 p-0">
        <For each={props.items}>{item => (
          <li class={itemClass}>
            <Show when={props.allowed} fallback={<X aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-muted-foreground" stroke-width={1.75} />}>
              <svg
                aria-hidden="true"
                class="mt-0.5 size-4 shrink-0 text-emerald-600"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.75"
                viewBox="0 0 16 16"
              >
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            </Show>
            <span class="min-w-0">{item}</span>
          </li>
        )}</For>
      </ul>
    </div>
  )
}

function PermissionGrant(props: PermissionGrantProps) {
  const [l, rest] = splitProps(props, ['capability', 'class', 'description', 'duration', 'onDeny', 'onGrant', 'restrictions', 'scope'])
  return (
    <section
      data-slot="permission-grant"
      {...rest}
      class={cx(
        'overflow-hidden rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        l.class,
      )}
    >
      <div class="flex gap-3 p-5">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6 text-muted-foreground">
          <KeyRound class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="m-0 font-sans text-lg leading-6 font-medium tracking-[-0.01em] text-foreground">Grant {l.capability}?</h3>
          <p class="m-0 mt-1 text-sm leading-5 text-muted-foreground">{l.description}</p>
          <div class="mt-4 space-y-4 rounded-[12px] bg-foreground/4 p-4">
            <Show when={l.scope.length > 0}>
              <PermissionGroup allowed items={l.scope} label="Can" />
            </Show>
            <Show when={(l.restrictions ?? []).length > 0}>
              <PermissionGroup allowed={false} items={l.restrictions ?? []} label="Can't" />
            </Show>
          </div>
          <p class="m-0 mt-3 flex items-center gap-2 text-[13px] leading-5 text-muted-foreground">
            <Clock aria-hidden="true" class="size-4 shrink-0" stroke-width={1.75} />
            {l.duration ?? 'This session'}
          </p>
        </div>
      </div>
      <div class="flex justify-end gap-2 px-5 pb-5">
        <button
          class="inline-flex h-7 items-center justify-center rounded-full px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => l.onDeny?.()}
          type="button"
        >
          Deny
        </button>
        <button
          class="inline-flex h-7 items-center justify-center rounded-full border-0 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-primary-foreground outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          onClick={() => l.onGrant?.()}
          type="button"
        >
          Grant access
        </button>
      </div>
    </section>
  )
}

export { PermissionGrant }
export type { PermissionGrantProps }
