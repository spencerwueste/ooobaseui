import { createEffect, createSignal, createUniqueId, For, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import CircleCheck from 'lucide-solid/icons/circle-check'
import Copy from 'lucide-solid/icons/copy'
import MessageSquare from 'lucide-solid/icons/message-square'
import ThumbsDown from 'lucide-solid/icons/thumbs-down'
import ThumbsUp from 'lucide-solid/icons/thumbs-up'
import { cx } from '../cx'

interface FeedbackFormProps extends Omit<JSX.FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'title'> {
  comment?: string
  onCancel?: () => void
  onCommentChange?: (comment: string) => void
  onReasonChange?: (reason: string) => void
  onSubmit?: () => void
  reason?: string
  reasons: string[]
  title?: string
}

const Tick = (p: { class: string; width: string }) => (
  <svg aria-hidden="true" class={p.class} fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width={p.width} viewBox="0 0 16 16">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)

function FeedbackForm(props: FeedbackFormProps) {
  const [l, rest] = splitProps(props, ['class', 'comment', 'onCancel', 'onCommentChange', 'onReasonChange', 'onSubmit', 'reason', 'reasons', 'title'])
  const commentId = createUniqueId()
  const [error, setError] = createSignal('')
  const [sent, setSent] = createSignal(false)

  return (
    <Show
      when={!sent()}
      fallback={
        <output
          data-slot="feedback-dialog"
          class={cx(
            'flex items-center gap-3 rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0',
            l.class,
          )}
        >
          <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6">
            <Tick class="size-4 text-emerald-600" width="1.75" />
          </span>
          <span class="text-[15px] leading-6 text-foreground">Thanks, your feedback was sent.</span>
        </output>
      }
    >
      <form
        data-slot="feedback-dialog"
        {...rest}
        class={cx(
          'rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
          l.class,
        )}
        onSubmit={event => {
          event.preventDefault()
          if (!l.reason && !(l.comment ?? '').trim()) {
            setError('Pick a reason or add a note.')
            return
          }
          setError('')
          l.onSubmit?.()
          setSent(true)
        }}
      >
        <header class="flex items-start gap-3">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6 text-muted-foreground">
            <MessageSquare class="size-4" stroke-width={1.75} />
          </span>
          <div>
            <h3 class="m-0 font-sans text-[15px] leading-6 font-medium text-foreground">{l.title ?? 'What could be better?'}</h3>
            <p class="m-0 mt-0.5 text-[13px] leading-5 text-muted-foreground">Your feedback helps improve the next response.</p>
          </div>
        </header>

        <fieldset class="m-0 mt-5 min-w-0 border-0 p-0">
          <legend class="sr-only">Feedback reason</legend>
          <div class="flex flex-wrap gap-1.5">
            <For each={l.reasons}>{item => (
              <button
                aria-pressed={l.reason === item}
                class={cx(
                  'inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[13px] leading-4 font-[450] transition-[background-color,color,scale] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] motion-reduce:active:scale-100',
                  l.reason === item ? 'bg-primary text-primary-foreground' : 'bg-foreground/6 text-foreground/80 hover:bg-foreground/10',
                )}
                onClick={() => {
                  setError('')
                  l.onReasonChange?.(item)
                }}
                type="button"
              >
                <Show when={l.reason === item}><Tick class="-ml-0.5 size-3.5" width="2" /></Show>
                {item}
              </button>
            )}</For>
          </div>
        </fieldset>

        <label class="mt-5 block text-sm leading-5 font-medium text-foreground/85" for={commentId}>
          Add a note <span class="font-[450] text-muted-foreground/70">· Optional</span>
        </label>
        <textarea
          class="mt-2 block min-h-20 w-full resize-none rounded-[12px] border-0 bg-foreground/4 px-3 py-2.5 text-sm font-[450] tracking-[-0.05px] text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring/40"
          id={commentId}
          onInput={event => {
            setError('')
            l.onCommentChange?.(event.currentTarget.value)
          }}
          placeholder="What should be different?"
          value={l.comment ?? ''}
        />

        <div class="mt-4 flex items-center justify-end gap-2">
          <p aria-live="polite" class="m-0 mr-auto text-[13px] leading-5 text-destructive">{error()}</p>
          <Show when={l.onCancel}>
            <button
              class="inline-flex h-7 items-center justify-center rounded-full px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => l.onCancel?.()}
              type="button"
            >
              Cancel
            </button>
          </Show>
          <button
            class="inline-flex h-7 items-center justify-center rounded-full border-0 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-primary-foreground outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            type="submit"
          >
            Send feedback
          </button>
        </div>
      </form>
    </Show>
  )
}

type FeedbackRating = 'down' | 'up' | null

interface FeedbackDialogProps extends Omit<FeedbackFormProps, 'onSubmit'> {
  defaultRating?: FeedbackRating
  onCopy?: () => void
  onRatingChange?: (rating: FeedbackRating) => void
  onSubmit?: (feedback: { comment: string; rating: 'down'; reason?: string }) => void
  rating?: FeedbackRating
}

const ACTION =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-muted aria-pressed:text-foreground'

function FeedbackDialog(props: FeedbackDialogProps) {
  const [l, rest] = splitProps(props, ['class', 'comment', 'defaultRating', 'onCancel', 'onCommentChange', 'onCopy', 'onRatingChange', 'onReasonChange', 'onSubmit', 'rating', 'reason'])
  const [internalRating, setInternalRating] = createSignal<FeedbackRating>(l.defaultRating ?? null)
  const [internalReason, setInternalReason] = createSignal<string>()
  const [internalComment, setInternalComment] = createSignal('')
  const [copied, setCopied] = createSignal(false)
  const current = () => (l.rating === undefined ? internalRating() : l.rating)
  const currentReason = () => l.reason ?? internalReason()
  const currentComment = () => l.comment ?? internalComment()

  createEffect(() => {
    if (!copied()) return
    const timer = setTimeout(() => setCopied(false), 1400)
    onCleanup(() => clearTimeout(timer))
  })

  function rate(next: FeedbackRating) {
    const value = current() === next ? null : next
    if (l.rating === undefined) setInternalRating(value)
    l.onRatingChange?.(value)
  }

  return (
    <div data-slot="feedback-dialog" class={cx('w-full font-sans text-sm tracking-[-0.05px]', l.class)}>
      <div aria-label="Rate this response" class="flex items-center gap-0.5 text-muted-foreground" role="toolbar">
        <button
          aria-label={copied() ? 'Copied' : 'Copy response'}
          class={ACTION}
          onClick={() => {
            setCopied(true)
            l.onCopy?.()
          }}
          type="button"
        >
          <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 motion-reduce:*:transition-opacity">
            <Copy class={cx('size-4', copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
            <CircleCheck class={cx('size-4', !copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
          </span>
        </button>
        <button aria-label="Good response" aria-pressed={current() === 'up'} class={ACTION} onClick={() => rate('up')} type="button">
          <span class={cx('flex', current() === 'up' && 'rich-thumb-up')}>
            <ThumbsUp class="size-4" stroke-width={1.75} />
          </span>
        </button>
        <button aria-label="Bad response" aria-pressed={current() === 'down'} class={ACTION} onClick={() => rate('down')} type="button">
          <span class={cx('flex', current() === 'down' && 'rich-thumb-down')}>
            <ThumbsDown class="size-4" stroke-width={1.75} />
          </span>
        </button>
        <Show when={current() === 'up'}>
          <span
            aria-live="polite"
            class="ml-2 text-[13px] leading-5 font-[450] transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:-translate-x-1 starting:opacity-0 motion-reduce:starting:translate-x-0"
          >
            Thanks for the feedback
          </span>
        </Show>
      </div>
      <Show when={current() === 'down'}>
        <div class="rich-reveal rich-reveal-slow">
          <div class="p-px pt-3">
            <FeedbackForm
              {...rest}
              comment={currentComment()}
              onCancel={() => {
                rate('down')
                l.onCancel?.()
              }}
              onCommentChange={value => {
                if (l.comment === undefined) setInternalComment(value)
                l.onCommentChange?.(value)
              }}
              onReasonChange={value => {
                if (l.reason === undefined) setInternalReason(value)
                l.onReasonChange?.(value)
              }}
              onSubmit={() => l.onSubmit?.({ comment: currentComment(), rating: 'down', reason: currentReason() })}
              reason={currentReason()}
            />
          </div>
        </div>
      </Show>
    </div>
  )
}

export { FeedbackDialog }
export type { FeedbackDialogProps, FeedbackFormProps, FeedbackRating }
