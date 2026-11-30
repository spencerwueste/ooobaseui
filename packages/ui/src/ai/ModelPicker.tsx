import { createSignal, For, Match, Show, Switch, type JSX } from 'solid-js'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import CheckIcon from 'lucide-solid/icons/check'
import ChevronDownIcon from 'lucide-solid/icons/chevron-down'
import ChevronRightIcon from 'lucide-solid/icons/chevron-right'
import { cx } from '../cx'
import { BTN, BTN_GHOST } from './PromptInputButton'

export interface ModelOption {
  description?: string
  provider?: 'openai' | 'claude'
  family?: string
  id: string
  name: string
  price?: string
  badge?: string
  requiresUpgrade?: boolean
  /** Not in the source: a custom mark shown instead of the provider's. */
  icon?: JSX.Element
}

export type ModelEffort = 'low' | 'medium' | 'high' | 'extra'

export interface ModelPickerProps {
  class?: string
  defaultValue?: string
  models: ModelOption[]
  moreModels?: ModelOption[]
  onValueChange?: (value: string) => void
  value?: string
  effort?: ModelEffort
  defaultEffort?: ModelEffort
  onEffortChange?: (effort: ModelEffort) => void
  onUpgrade?: (modelId: string) => void
  footer?: JSX.Element
}

const surface =
  'z-50 w-80 max-h-[var(--kb-popper-content-available-height)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[16px] bg-card p-1.5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card outline-none origin-[var(--kb-menu-content-transform-origin)] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none'
const surfaceNarrow = surface.replace('w-80 ', 'w-64 ')
const row =
  'flex w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-left outline-none data-[highlighted]:bg-muted data-[disabled]:cursor-default data-[disabled]:opacity-50'
const separator = 'mx-3 my-1 h-px border-0 bg-border/60'
const effortLabels: Record<ModelEffort, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  extra: 'Extra',
}

// The source loads /icons/providers/*.svg; here the marks are drawn inline so the kit ships no image files.
function ModelProviderIcon(props: { provider?: ModelOption['provider']; icon?: JSX.Element }) {
  return (
    <Switch>
      <Match when={props.icon}><span aria-hidden="true" class="grid size-4 shrink-0 place-items-center">{props.icon}</span></Match>
      <Match when={props.provider === 'claude'}>
        <svg aria-hidden="true" class="size-4 shrink-0 text-[#d97757]" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2M5.5 2l5 12M10.5 2l-5 12M2 5.5l12 5M2 10.5l12-5" />
        </svg>
      </Match>
      <Match when={props.provider === 'openai'}>
        <svg aria-hidden="true" class="size-4 shrink-0 text-foreground" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">
          <path d="M8 1.6 13.5 4.8v6.4L8 14.4 2.5 11.2V4.8Z" />
          <path d="M8 1.6v6.4l5.5 3.2M8 8l-5.5 3.2M2.5 4.8 8 8l5.5-3.2" />
        </svg>
      </Match>
    </Switch>
  )
}

/** A compact model menu: models with descriptions and badges, an effort submenu, more models and an optional footer. */
export function ModelPicker(props: ModelPickerProps) {
  const [internalValue, setInternalValue] = createSignal(props.defaultValue ?? props.models.find(model => !model.requiresUpgrade)?.id ?? '')
  const [internalEffort, setInternalEffort] = createSignal<ModelEffort>(props.defaultEffort ?? 'medium')
  const selectedValue = () => props.value ?? internalValue()
  const selectedEffort = () => props.effort ?? internalEffort()
  const moreModels = () => props.moreModels ?? []
  const selectedModel = () => [...props.models, ...moreModels()].find(model => model.id === selectedValue())

  function selectModel(id: string) {
    if (props.value === undefined) setInternalValue(id)
    props.onValueChange?.(id)
  }

  const ModelRows = (p: { items: ModelOption[] }) => (
    <For each={p.items}>{model => {
      const content = () => (
        <>
          <ModelProviderIcon provider={model.provider} icon={model.icon} />
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-center gap-2 text-sm">
              {model.name}
              <Show when={model.badge || model.family}>
                <span class="rounded-sm bg-muted px-1.5 text-xs leading-5">{model.badge ?? model.family}</span>
              </Show>
            </span>
            <Show when={model.description}><span class="mt-0.5 block text-xs leading-5">{model.description}</span></Show>
          </span>
        </>
      )
      return (
        <Show when={model.requiresUpgrade} fallback={
          <DropdownMenu.RadioItem class={row} value={model.id} closeOnSelect>
            {content()}
            <Show when={model.price}><span class="text-xs">{model.price}</span></Show>
            <DropdownMenu.ItemIndicator class="ml-auto shrink-0"><CheckIcon class="size-4" stroke-width={1.75} /></DropdownMenu.ItemIndicator>
          </DropdownMenu.RadioItem>
        }>
          <DropdownMenu.Item class={row} disabled={!props.onUpgrade} onSelect={() => props.onUpgrade?.(model.id)}>
            {content()}
            <span class="shrink-0 rounded-full bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-2.5 py-1 text-xs leading-4 text-primary-foreground">
              Upgrade
            </span>
          </DropdownMenu.Item>
        </Show>
      )
    }}</For>
  )

  return (
    <DropdownMenu placement="bottom-end" gutter={8}>
      <DropdownMenu.Trigger
        class={cx(BTN, BTN_GHOST, 'group/model-picker h-8 gap-2 rounded-full px-3 text-sm font-[450] tracking-[-0.05px] text-muted-foreground hover:text-foreground', props.class)}>
        <ModelProviderIcon provider={selectedModel()?.provider} icon={selectedModel()?.icon} />
        <span class="max-w-40 truncate">{selectedModel()?.name ?? 'Select model'}</span>
        <span class="text-muted-foreground/80">{effortLabels[selectedEffort()]}</span>
        <ChevronDownIcon class="size-3.5 transition-[rotate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[expanded]/model-picker:rotate-180" stroke-width={1.75} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content class={surface}>
          <DropdownMenu.RadioGroup value={selectedValue()} onChange={selectModel}>
            <ModelRows items={props.models} />
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator class={separator} />
          <DropdownMenu.Sub gutter={6}>
            <DropdownMenu.SubTrigger class={row}>
              Effort <span class="ml-auto text-xs">{effortLabels[selectedEffort()]}</span>
              <ChevronRightIcon class="size-3.5" stroke-width={1.75} />
            </DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent class={surfaceNarrow}>
                <p class="m-0 px-3 py-2 text-xs leading-5">Higher effort gives the model more time to work through complex tasks.</p>
                <DropdownMenu.RadioGroup value={selectedEffort()}
                  onChange={next => {
                    if (props.effort === undefined) setInternalEffort(next as ModelEffort)
                    props.onEffortChange?.(next as ModelEffort)
                  }}>
                  <For each={Object.keys(effortLabels) as ModelEffort[]}>{level => (
                    <DropdownMenu.RadioItem class={row} value={level} closeOnSelect={false}>
                      {effortLabels[level]}
                      <DropdownMenu.ItemIndicator class="ml-auto"><CheckIcon class="size-4" stroke-width={1.75} /></DropdownMenu.ItemIndicator>
                    </DropdownMenu.RadioItem>
                  )}</For>
                </DropdownMenu.RadioGroup>
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
          <Show when={moreModels().length > 0}>
            <DropdownMenu.Separator class={separator} />
            <DropdownMenu.Sub gutter={6}>
              <DropdownMenu.SubTrigger class={row}>
                More models
                <ChevronRightIcon class="ml-auto size-3.5" stroke-width={1.75} />
              </DropdownMenu.SubTrigger>
              <DropdownMenu.Portal>
                <DropdownMenu.SubContent class={surface}>
                  <DropdownMenu.RadioGroup value={selectedValue()} onChange={selectModel}>
                    <ModelRows items={moreModels()} />
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.SubContent>
              </DropdownMenu.Portal>
            </DropdownMenu.Sub>
          </Show>
          <Show when={props.footer}>
            <DropdownMenu.Separator class={separator} />
            <div class="px-3 py-2 text-xs leading-5">{props.footer}</div>
          </Show>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu>
  )
}
