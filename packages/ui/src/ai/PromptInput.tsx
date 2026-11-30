import { createSignal, For, Show, splitProps, type JSX } from 'solid-js'
import ArrowUpIcon from 'lucide-solid/icons/arrow-up'
import CloseIcon from 'lucide-solid/icons/circle-x'
import SquareIcon from 'lucide-solid/icons/square'
import { cx } from '../cx'
import { ModelPicker, type ModelEffort, type ModelOption } from './ModelPicker'
import { BTN, BTN_PRIMARY, BTN_SECONDARY } from './PromptInputButton'
import { additionalModels, defaultModels } from './PromptInputModelOptions'
import { PromptToolsMenu, promptTools, type PromptTool } from './PromptInputToolsMenu'

export { additionalModels, defaultModels } from './PromptInputModelOptions'
export { PromptToolsMenu, promptTools, type PromptTool } from './PromptInputToolsMenu'

export interface PromptInputProps extends Omit<JSX.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> {
  defaultValue?: string
  model?: string
  models?: ModelOption[]
  moreModels?: ModelOption[]
  onModelChange?: (model: string) => void
  effort?: ModelEffort
  onEffortChange?: (effort: ModelEffort) => void
  onSubmit?: (value: string, selection: { model: string; effort: ModelEffort; tool?: PromptTool; files: File[] }) => void
  onToolSelect?: (tool: PromptTool) => void
  onFilesChange?: (files: File[]) => void
  onValueChange?: (value: string) => void
  pending?: boolean
  placeholder?: string
  value?: string
  /** Chips for what the message is about (a picked row, highlighted text…), shown inside the box above the text. */
  context?: JSX.Element
  /** A small composer for pop-ups: no tools menu or model picker, a shorter box, a smaller send button. */
  compact?: boolean
  textareaRef?: (el: HTMLTextAreaElement) => void
}

export const promptChipClass = cx(
  BTN, BTN_SECONDARY,
  'h-6 gap-1 rounded-md px-2 text-xs font-medium [&_svg]:size-3',
  'transition-[opacity,scale,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100',
).replace(' transition-all', '')

/** An auto-growing composer with a tools menu, file chips, a model picker and a send / stop button. */
export function PromptInput(props: PromptInputProps) {
  const [l, rest] = splitProps(props, [
    'class', 'defaultValue', 'onValueChange', 'value', 'model', 'models', 'moreModels', 'onModelChange', 'effort',
    'onEffortChange', 'onSubmit', 'onToolSelect', 'onFilesChange', 'pending', 'placeholder', 'context', 'compact', 'textareaRef',
  ])
  const models = () => l.models ?? defaultModels
  const moreModels = () => l.moreModels ?? additionalModels
  const [internalValue, setInternalValue] = createSignal(l.defaultValue ?? '')
  const value = () => l.value ?? internalValue()
  const setValue = (next: string) => {
    if (l.value === undefined) setInternalValue(next)
    l.onValueChange?.(next)
  }
  const [selectedTool, setSelectedTool] = createSignal<PromptTool>()
  const [files, setFiles] = createSignal<File[]>([])
  const [internalModel, setInternalModel] = createSignal(models().find(item => !item.requiresUpgrade)?.id ?? '')
  const [internalEffort, setInternalEffort] = createSignal<ModelEffort>('medium')
  const selectedModel = () => l.model ?? internalModel()
  const selectedEffort = () => l.effort ?? internalEffort()
  let fileInput!: HTMLInputElement
  let textarea!: HTMLTextAreaElement

  function resizeTextarea(element: HTMLTextAreaElement) {
    element.style.height = '0px'
    element.style.height = `${Math.min(element.scrollHeight, 240)}px`
  }

  function updateFiles(next: File[]) {
    setFiles(next)
    l.onFilesChange?.(next)
  }

  function submitPrompt() {
    const prompt = value().trim()
    if (!prompt || l.pending) return
    l.onSubmit?.(prompt, { model: selectedModel(), effort: selectedEffort(), tool: selectedTool(), files: files() })
    updateFiles([])
    setValue('')
    textarea.style.height = '0px'
  }

  return (
    <form data-slot="prompt-input" {...rest}
      class={cx('w-full rounded-[16px] border-[0.5px] border-border bg-card', l.compact ? 'relative p-1.5' : 'p-2.5', ' transition-colors focus-within:border-input-hover shadow-[0_1px_0_rgb(0_0_0/0.04),0_6px_8px_-6px_rgb(0_0_0/0.08)]', l.class)}
      onSubmit={event => {
        event.preventDefault()
        submitPrompt()
      }}>
      <input ref={fileInput} type="file" multiple class="hidden" aria-label="Upload files"
        onChange={event => {
          updateFiles([...files(), ...Array.from(event.currentTarget.files ?? [])])
          event.currentTarget.value = ''
        }} />
      <Show when={files().length > 0 || selectedTool() || l.context}>
        <div class="flex flex-wrap gap-1.5 px-1.5 py-1">
          {l.context}
          <Show when={selectedTool()}>{tool => (
            <button type="button" class={promptChipClass} aria-label="Clear selected tool" onClick={() => setSelectedTool(undefined)}>
              {promptTools.find(item => item.id === tool())?.label}
              <CloseIcon stroke-width={1.75} />
            </button>
          )}</Show>
          <For each={files()}>{(file, index) => (
            <button type="button" class={cx(promptChipClass, 'max-w-48')} aria-label={`Remove ${file.name}`}
              onClick={() => updateFiles(files().filter((_, fileIndex) => fileIndex !== index()))}>
              <span class="truncate">{file.name}</span>
              <CloseIcon stroke-width={1.75} />
            </button>
          )}</For>
        </div>
      </Show>
      <textarea ref={el => { textarea = el; l.textareaRef?.(el) }} aria-label="Message" rows={1} placeholder={l.placeholder ?? 'Ask anything…'} value={value()}
        // Inline, because the theme's global :focus-visible outline outranks the `outline-none` utility. The box
        // around the whole prompt darkens its border instead (focus-within).
        style={{ outline: 'none' }}
        class={cx('block w-full resize-none rounded-md border-0 bg-transparent px-2 py-1.5 font-[450]', l.compact ? 'min-h-8 pr-10 text-[0.8125rem]/5' : 'min-h-18 text-[15px]/6', ' tracking-normal text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground')}
        onInput={event => {
          setValue(event.currentTarget.value)
          resizeTextarea(event.currentTarget)
        }}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault()
            submitPrompt()
          }
        }} />
      <div class={cx('flex items-center justify-between gap-2', l.compact ? 'absolute bottom-1.5 right-1.5' : 'pt-2')}>
        <div class={cx('flex items-center gap-1', l.compact && 'hidden')}>
          <PromptToolsMenu
            onSelect={tool => {
              if (tool === 'files') fileInput.click()
              else setSelectedTool(tool)
              l.onToolSelect?.(tool)
            }} />
          <ModelPicker models={models()} moreModels={moreModels()} value={selectedModel()} effort={selectedEffort()}
            onValueChange={next => {
              if (l.model === undefined) setInternalModel(next)
              l.onModelChange?.(next)
            }}
            onEffortChange={next => {
              if (l.effort === undefined) setInternalEffort(next)
              l.onEffortChange?.(next)
            }} />
        </div>
        <button aria-label={l.pending ? 'Stop response' : 'Send message'} disabled={!l.pending && !value().trim()}
          type={l.pending ? 'button' : 'submit'}
          class={cx(BTN, BTN_PRIMARY, 'rounded-full text-sm font-medium', l.compact ? 'ml-auto size-7' : 'size-9')}>
          <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 *:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:*:transition-opacity">
            <ArrowUpIcon aria-hidden="true" class={cx('size-4 place-self-center', l.pending && 'scale-75 opacity-0')} stroke-width={1.75} />
            <SquareIcon aria-hidden="true" class={cx('size-3 place-self-center fill-current', !l.pending && 'scale-75 opacity-0')} stroke-width={1.75} />
          </span>
        </button>
      </div>
    </form>
  )
}
