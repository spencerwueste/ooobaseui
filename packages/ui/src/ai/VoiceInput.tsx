import { createSignal, For, Index, Show, splitProps, type JSX } from 'solid-js'
import MicIcon from 'lucide-solid/icons/mic'
import PauseIcon from 'lucide-solid/icons/pause'
import ArrowUpIcon from 'lucide-solid/icons/arrow-up'
import TrashIcon from 'lucide-solid/icons/trash'
import { cx } from '../cx'
import { BTN, BTN_GHOST, BTN_PRIMARY } from './PromptInputButton'

export interface VoiceInputProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  duration?: string
  onCancel?: () => void
  onRecordingChange?: (recording: boolean) => void
  onSend?: () => void
  placeholder?: string
  recording?: boolean
  transcript?: string
}

const waveform = [32, 23, 10, 54, 54, 46, 32, 23, 12, 55, 98, 46, 54, 33, 23, 34, 54, 46, 32, 23, 13, 45, 64, 54]

const primaryButton = cx(BTN, BTN_PRIMARY, 'rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.18)]')

/** A recording control: live transcript, a scrolling waveform under a red playhead, and discard / send once there is a take. */
export function VoiceInput(props: VoiceInputProps) {
  const [l, rest] = splitProps(props, ['class', 'duration', 'onCancel', 'onRecordingChange', 'onSend', 'placeholder', 'recording', 'transcript'])
  const [internalRecording, setInternalRecording] = createSignal(false)
  const duration = () => l.duration ?? '00:00'
  const isRecording = () => l.recording ?? internalRecording()
  const hasTake = () => Boolean(l.transcript) || duration() !== '00:00'

  function toggleRecording() {
    const next = !isRecording()
    if (l.recording === undefined) setInternalRecording(next)
    l.onRecordingChange?.(next)
  }

  return (
    <div data-recording={isRecording()} data-slot="voice-input" {...rest}
      class={cx('w-full rounded-[16px] bg-muted p-4 text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}>
      <p aria-live="polite" class="m-0 min-h-12 px-1 pb-3 leading-6">
        <Show when={l.transcript} fallback={<span>{isRecording() ? 'Listening…' : (l.placeholder ?? 'Tap the microphone and start speaking')}</span>}>
          <Index each={l.transcript!.split(' ')}>{word => <span class="voice-input-word">{word()}{' '}</span>}</Index>
        </Show>
      </p>
      <div class="flex items-center gap-4">
        <button type="button" aria-pressed={isRecording()} onClick={toggleRecording}
          aria-label={isRecording() ? 'Pause recording' : hasTake() ? 'Resume recording' : 'Start recording'}
          class={cx('size-12', primaryButton)}>
          <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 *:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:*:transition-opacity">
            <MicIcon aria-hidden="true" class={cx('size-5', isRecording() && 'scale-75 opacity-0')} stroke-width={1.75} />
            <PauseIcon aria-hidden="true" class={cx('size-5 fill-current', !isRecording() && 'scale-75 opacity-0')} stroke-width={1.75} />
          </span>
        </button>
        <div aria-hidden="true" class="relative h-20 min-w-0 flex-1 overflow-hidden rounded-[10px] bg-muted">
          <div class="absolute inset-x-0 inset-y-[24%]"
            style={{ 'mask-image': 'linear-gradient(to right, #000 50%, #0003 50%)', '-webkit-mask-image': 'linear-gradient(to right, #000 50%, #0003 50%)' }}>
            <div class="voice-input-waveform flex h-full w-[200%]" style={{ 'animation-play-state': isRecording() ? 'running' : 'paused' }}>
              <For each={[0, 1]}>{() => (
                <div class="flex h-full w-1/2 shrink-0 items-center justify-around">
                  <For each={waveform}>{height => <span class="w-0.5 shrink-0 rounded-full bg-muted-foreground" style={{ height: `${height}%` }} />}</For>
                </div>
              )}</For>
            </div>
          </div>
          <div class="absolute inset-y-0 left-1/2 w-px bg-destructive">
            <span class="absolute bottom-0 left-1/2 size-0 -translate-x-1/2 border-x-[5px] border-b-[6px] border-x-transparent border-b-destructive" />
          </div>
        </div>
      </div>
      <div class="mt-3 flex h-8 items-center gap-2 px-1">
        <span class="relative flex size-2" aria-hidden="true">
          <Show when={isRecording()}>
            <span class="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-75 motion-reduce:animate-none" />
          </Show>
          <span class={cx('relative inline-flex size-2 rounded-full', isRecording() ? 'bg-destructive' : 'bg-muted-foreground')} />
        </span>
        <span class="text-xs leading-5 tabular-nums">{duration()}</span>
        <span class="sr-only">{isRecording() ? 'Recording' : hasTake() ? 'Recording paused' : 'Not recording'}</span>
        <Show when={hasTake() && (l.onCancel || l.onSend)}>
          <div class="ml-auto flex items-center gap-1.5 duration-200 animate-in fade-in-0 slide-in-from-right-1.5 motion-reduce:animate-none">
            <Show when={l.onCancel}>
              <button type="button" onClick={() => l.onCancel?.()}
                class={cx(BTN, BTN_GHOST, 'h-8 gap-1 rounded-full px-3 text-[0.8rem] font-medium text-muted-foreground [&_svg]:size-3.5')}>
                <TrashIcon aria-hidden="true" stroke-width={1.75} /> Discard
              </button>
            </Show>
            <Show when={l.onSend}>
              <button type="button" aria-label="Send recording" onClick={() => l.onSend?.()} class={cx('size-8', primaryButton)}>
                <ArrowUpIcon aria-hidden="true" class="size-4" stroke-width={1.75} />
              </button>
            </Show>
          </div>
        </Show>
      </div>
    </div>
  )
}
