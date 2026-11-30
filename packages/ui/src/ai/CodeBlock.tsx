import { For, Show, createMemo, createSignal, mergeProps, onCleanup, splitProps, type JSX } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import Copy from 'lucide-solid/icons/copy'
import { cx } from '../cx'
import { codeTokenStyle, highlightCode } from './CodeBlockHighlight'

interface CodeBlockProps extends JSX.HTMLAttributes<HTMLElement> {
  code: string
  filename?: string
  highlightLines?: number[]
  language?: string
  showLineNumbers?: boolean
}

function CodeBlock(props: CodeBlockProps) {
  const merged = mergeProps({ highlightLines: [] as number[], language: 'text', showLineNumbers: true }, props)
  const [local, rest] = splitProps(merged, ['class', 'code', 'filename', 'highlightLines', 'language', 'showLineNumbers'])
  const [copied, setCopied] = createSignal(false)
  const highlighted = createMemo(() => new Set(local.highlightLines))
  const lines = createMemo(() => highlightCode(local.code.trim(), local.language === 'shell' ? 'bash' : local.language))
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  async function copyCode() {
    await navigator.clipboard.writeText(local.code)
    setCopied(true)
    clearTimeout(timer)
    timer = setTimeout(() => setCopied(false), 1600)
  }

  return (
    <figure
      data-slot="agent-code-block"
      {...rest}
      class={cx('overflow-hidden rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', local.class)}
    >
      <figcaption class="flex h-10 items-center gap-2 px-3 metadata-label">
        <Show when={/\.tsx?$/i.test(local.filename ?? '') || ['ts', 'tsx', 'typescript'].includes(local.language)}>
          <TypeScriptIcon aria-hidden="true" class="size-4 shrink-0 text-[#3178c6]" />
        </Show>
        <span class="min-w-0 truncate text-[13px]">{local.filename ?? local.language}</span>
        <button
          aria-label="Copy code"
          class="ml-auto inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          onClick={copyCode}
          type="button"
        >
          <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 *:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:*:transition-opacity">
            <Copy class={cx('size-3', copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
            <Check class={cx('size-3', !copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
          </span>
        </button>
      </figcaption>
      <pre class="overflow-x-auto bg-transparent pb-4 font-mono text-[13px] leading-6 text-foreground">
        <code>
          <For each={lines()}>
            {(line, lineIndex) => (
              <span class={cx('block min-w-max px-4', highlighted().has(lineIndex() + 1) && 'bg-foreground/[0.045]')}>
                <Show when={local.showLineNumbers}>
                  <span aria-hidden="true" class="mr-5 inline-block w-4 text-right text-muted-foreground/55 select-none">
                    {lineIndex() + 1}
                  </span>
                </Show>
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

export { CodeBlock }
export type { CodeBlockProps }

function TypeScriptIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg fill="currentColor" height="1em" viewBox="0 0 24 24" width="1em" {...props}>
      <path d="M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75q.918 0 1.627.111a6.4 6.4 0 0 1 1.306.34v2.458a4 4 0 0 0-.643-.361a5 5 0 0 0-.717-.26a5.5 5.5 0 0 0-1.426-.2q-.45 0-.819.086a2.1 2.1 0 0 0-.623.242q-.254.156-.393.374a.9.9 0 0 0-.14.49q0 .294.156.529q.156.234.443.444c.287.21.423.276.696.41q.41.203.926.416q.705.296 1.266.628q.561.333.963.753q.402.418.614.957q.213.538.214 1.253q0 .986-.373 1.656a3 3 0 0 1-1.012 1.085a4.4 4.4 0 0 1-1.487.596q-.85.18-1.79.18a10 10 0 0 1-1.84-.164a5.5 5.5 0 0 1-1.512-.493v-2.63a5.03 5.03 0 0 0 3.237 1.2q.5 0 .872-.09q.373-.09.623-.25q.249-.162.373-.38a1.02 1.02 0 0 0-.074-1.089a2.1 2.1 0 0 0-.537-.5a5.6 5.6 0 0 0-.807-.444a28 28 0 0 0-1.007-.436q-1.377-.575-2.053-1.405t-.676-2.005q0-.92.369-1.582q.368-.662 1.004-1.089a4.5 4.5 0 0 1 1.47-.629a7.5 7.5 0 0 1 1.77-.201m-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z" />
    </svg>
  )
}
