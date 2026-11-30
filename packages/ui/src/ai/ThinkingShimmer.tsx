import { mergeProps, splitProps, type JSX } from 'solid-js'
import Sparkles from 'lucide-solid/icons/sparkles'
import { cx } from '../cx'

interface ThinkingShimmerProps extends JSX.HTMLAttributes<HTMLDivElement> {
  label?: string
}

function ThinkingShimmer(props: ThinkingShimmerProps) {
  const merged = mergeProps({ label: 'Thinking' }, props)
  const [local, rest] = splitProps(merged, ['class', 'label'])
  return (
    <div
      aria-live="polite"
      data-slot="thinking-shimmer"
      {...rest}
      class={cx('flex items-center gap-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', local.class)}
    >
      <Sparkles class="size-4 animate-pulse motion-reduce:animate-none" stroke-width={1.75} />
      <span class="agent-text-shimmer">{local.label}</span>
    </div>
  )
}

export { ThinkingShimmer }
export type { ThinkingShimmerProps }
