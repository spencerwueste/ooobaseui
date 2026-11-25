// The sign-in page, as Pixposa draws it: the picture on one half, the form centred on the other. Three modes: sign in,
// create an account (when the auth service allows sign-up), and forgot password. Signing in lands on `?next=`.
import { createSignal, Match, Show, Switch } from 'solid-js'
import { useNavigate, useSearchParams } from '@solidjs/router'
import Eye from 'lucide-solid/icons/eye'
import EyeOff from 'lucide-solid/icons/eye-off'
import Loader from 'lucide-solid/icons/loader-circle'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import { Mark, cx } from '@base/ui'
import { SITE } from '@base/config'
import { LoginPicture } from '../components/LoginPicture'
import { account, authClient } from '../auth'

const FIELD = 'block h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base text-foreground outline-none transition-colors placeholder:text-faint hover:border-input-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25'
const BUTTON = 'flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border text-base font-medium transition-colors disabled:cursor-default disabled:opacity-45'
const PRIMARY = cx(BUTTON, 'mt-1 border-transparent bg-primary text-primary-foreground hover:bg-primary-hover')
const LINK = 'cursor-pointer text-sm text-muted-foreground hover:text-foreground'

/** Only same-app paths, so `?next=https://elsewhere` can't send someone off-site after signing in. */
const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n.replace(/^\/app/, '') || '/' : '/')

export default function SignIn() {
  const nav = useNavigate()
  const [params] = useSearchParams<{ next?: string; mode?: string; email?: string }>()
  const [mode, setMode] = createSignal<'sign-in' | 'sign-up' | 'reset'>(params.mode === 'sign-up' ? 'sign-up' : 'sign-in')
  const [name, setName] = createSignal('')
  const [email, setEmail] = createSignal(params.email ?? '')
  const [password, setPassword] = createSignal('')
  const [show, setShow] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [sent, setSent] = createSignal(false)

  const go = (m: 'sign-in' | 'sign-up' | 'reset') => { setMode(m); setError(''); setSent(false) }
  const done = async () => { await account.refresh(); nav(safeNext(params.next), { replace: true }) }

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (mode() === 'sign-in') {
        const r = await authClient.signIn.email({ email: email().trim(), password: password() })
        if (r.error) return setError(r.error.status === 401 ? 'That email and password don’t match an account.' : r.error.message ?? 'Couldn’t sign in.')
        await done()
      } else if (mode() === 'sign-up') {
        const r = await authClient.signUp.email({ name: name().trim(), email: email().trim(), password: password() })
        if (r.error) return setError(r.error.message ?? 'Couldn’t create the account.')
        await done()
      } else {
        // Says "sent" whatever happens, so the form never tells a stranger which addresses have accounts.
        await authClient.requestPasswordReset({ email: email().trim(), redirectTo: `${location.origin}/app/reset-password` })
        setSent(true)
      }
    } catch (err) {
      setError((err as Error).message || 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div class="flex min-h-svh bg-card">
      <aside class="relative m-2.5 hidden overflow-hidden rounded-xl bg-background lg:block lg:w-1/2 lg:shrink-0">
        <LoginPicture />
        <Mark class="absolute left-8 top-8 size-16" />
      </aside>

      <div class="flex flex-1 flex-col px-6">
        <div class="flex flex-1 items-center justify-center py-12">
          <div class="w-full max-w-[26rem] text-center">
            <Mark class="mx-auto mb-6 size-12 lg:hidden" />
            <h1 class="m-0 font-serif text-[2rem] font-normal leading-tight tracking-[-0.01em]">
              <Switch>
                <Match when={mode() === 'sign-in'}>Welcome to {SITE.name}</Match>
                <Match when={mode() === 'sign-up'}>Create your account</Match>
                <Match when={mode() === 'reset'}>Reset your password</Match>
              </Switch>
            </h1>
            <p class="m-0 mt-3 text-base text-muted-foreground">
              <Switch>
                <Match when={mode() === 'sign-in'}>Sign in</Match>
                <Match when={mode() === 'sign-up'}>Then create or join an organization</Match>
                <Match when={mode() === 'reset'}>We’ll email you a link to choose a new one</Match>
              </Switch>
            </p>

            <form onSubmit={submit} class="mt-8 flex flex-col gap-3 text-left">
              <Show when={mode() === 'sign-up'}>
                <input aria-label="Your name" class={FIELD} placeholder="Your name" autocomplete="name" required value={name()} onInput={e => setName(e.currentTarget.value)} />
              </Show>
              <input type="email" aria-label="Email" class={FIELD} placeholder="Work email" autocomplete="username" autofocus required
                value={email()} onInput={e => { setEmail(e.currentTarget.value); setSent(false) }} />
              <Show when={mode() !== 'reset'}>
                <div class="relative">
                  <input type={show() ? 'text' : 'password'} aria-label="Password" class={cx(FIELD, 'pr-11')}
                    placeholder={mode() === 'sign-up' ? 'Password (10 characters or more)' : 'Password'} minLength={mode() === 'sign-up' ? 10 : undefined}
                    autocomplete={mode() === 'sign-up' ? 'new-password' : 'current-password'} required value={password()} onInput={e => setPassword(e.currentTarget.value)} />
                  <button type="button" onClick={() => setShow(!show())} aria-label={show() ? 'Hide password' : 'Show password'} aria-pressed={show()}
                    class="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground">
                    <Show when={show()} fallback={<Eye class="size-4" />}><EyeOff class="size-4" /></Show>
                  </button>
                </div>
              </Show>
              <Show when={mode() === 'sign-in'}>
                <div class="-mt-1 flex justify-end"><button type="button" class={LINK} onClick={() => go('reset')}>Forgot password?</button></div>
              </Show>
              <Show when={error()}><p class="m-0 text-base text-destructive" role="alert">{error()}</p></Show>
              <Show when={sent()}>
                <p class="m-0 text-base text-muted-foreground" role="status">If {email()} has an account, a reset link is on its way. (In development it’s printed in the auth service’s console.)</p>
              </Show>
              <button type="submit" disabled={busy() || (mode() === 'reset' && sent())} class={PRIMARY}>
                <Show when={busy()}><Loader class="size-4 animate-spin" /></Show>
                <Switch><Match when={mode() === 'sign-in'}>Continue</Match><Match when={mode() === 'sign-up'}>Create account</Match><Match when={mode() === 'reset'}>Send reset link</Match></Switch>
              </button>
            </form>

            <p class="m-0 mt-6 text-sm text-muted-foreground">
              <Switch>
                <Match when={mode() === 'sign-in'}>New here? <button type="button" class={cx(LINK, 'font-medium text-foreground underline')} onClick={() => go('sign-up')}>Create an account</button></Match>
                <Match when={mode() === 'sign-up'}>Have an account? <button type="button" class={cx(LINK, 'font-medium text-foreground underline')} onClick={() => go('sign-in')}>Sign in</button></Match>
                <Match when={mode() === 'reset'}><button type="button" class={cx(LINK, 'inline-flex items-center gap-1')} onClick={() => go('sign-in')}><ArrowLeft class="size-3.5" /> Back to sign in</button></Match>
              </Switch>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
