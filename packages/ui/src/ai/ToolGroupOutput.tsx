import { For, createMemo, createSignal, mergeProps, onCleanup, splitProps, type JSX } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import Copy from 'lucide-solid/icons/copy'
import { cx } from '../cx'
import { codeTokenStyle, highlightCode } from './CodeBlockHighlight'

interface ToolGroupOutputProps extends JSX.HTMLAttributes<HTMLElement> {
  code: string
  language?: string
}

function ToolGroupOutput(props: ToolGroupOutputProps) {
  const merged = mergeProps({ language: 'json' }, props)
  const [local, rest] = splitProps(merged, ['class', 'code', 'language'])
  const [copied, setCopied] = createSignal(false)
  const lines = createMemo(() => highlightCode(local.code.trim(), local.language === 'shell' ? 'bash' : local.language))
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  async function copyOutput() {
    await navigator.clipboard.writeText(local.code)
    setCopied(true)
    clearTimeout(timer)
    timer = setTimeout(() => setCopied(false), 1400)
  }

  return (
    <figure {...rest} class={cx('relative z-10 overflow-hidden rounded-[16px] bg-card shadow-card', local.class)}>
      <figcaption class="flex h-10 items-center px-4 text-xs leading-5 font-[450] text-muted-foreground uppercase">
        {local.language}
        <button
          aria-label={copied() ? 'Copied output' : 'Copy output'}
          class="ml-auto inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          onClick={copyOutput}
          title={copied() ? 'Copied' : 'Copy'}
          type="button"
        >
          <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 *:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:*:transition-opacity">
            <Copy class={cx('size-4', copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
            <Check class={cx('size-4', !copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
          </span>
        </button>
      </figcaption>
      <pre class="overflow-x-auto bg-transparent px-4 pt-1 pb-4 font-mono text-xs leading-6 text-foreground">
        <code>
          <For each={lines()}>
            {(line) => (
              <span class="block min-w-max">
                <For each={line} fallback={'\n'}>
                  {(token) => <span style={codeTokenStyle(token.type)}>{token.text}</span>}
                </For>
              </span>
            )}
          </For>
        </code>
      </pre>
    </figure>
  )
}

export { ToolGroupOutput }
export type { ToolGroupOutputProps }
