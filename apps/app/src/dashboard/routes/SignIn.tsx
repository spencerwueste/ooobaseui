// The sign-in page. Its layout is part of the organization's brand (stores/identity.ts): the picture on one half and
// the form centred on the other, as Pixposa draws it (the default); the brand's own colour, name and line on that half
// instead; or the form alone in a card over the backdrop. Three modes: sign in,
// create an account (when the auth service allows sign-up), and forgot password. A correct password is followed by a
// second screen asking for the 6-digit code mailed to the address. Signing in lands on `?next=`.
//
// `preview` (routes/Preview.tsx) opens it on one of its screens with nothing sent to the auth service.
import { createSignal, Match, Show, Switch } from 'solid-js'
import { useNavigate, useSearchParams } from '@solidjs/router'
import Eye from 'lucide-solid/icons/eye'
import EyeOff from 'lucide-solid/icons/eye-off'
import Loader from 'lucide-solid/icons/loader-circle'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import { cx } from '@base/ui'
import { SITE } from '@base/config'
import { LoginPicture } from '../components/LoginPicture'
import { BrandMark } from '../components/BrandMark'
import { DotBackdrop } from '../components/DotBackdrop'
import { identity, productName } from '../stores/identity'
import { theme } from '../stores/theme'
import { account, authClient } from '../auth'

const FIELD = 'block h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base text-foreground outline-none transition-colors placeholder:text-faint hover:border-input-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25'
const BUTTON = 'flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border text-base font-medium transition-colors disabled:cursor-default disabled:opacity-45'
const PRIMARY = cx(BUTTON, 'btn btn-primary mt-1')
const LINK = 'cursor-pointer text-sm text-muted-foreground hover:text-foreground'

/** Only same-app paths, so `?next=https://elsewhere` can't send someone off-site after signing in. */
const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n.replace(/^\/app/, '') || '/' : '/')

export type SignInPreview = 'sign-in' | 'sign-up' | 'reset' | 'reset-sent' | 'code'

export default function SignIn(props: { preview?: SignInPreview }) {
  const pv = props.preview
  const nav = useNavigate()
  const [params] = useSearchParams<{ next?: string; mode?: string; email?: string }>()
  const [mode, setMode] = createSignal<'sign-in' | 'sign-up' | 'reset'>(pv === 'reset' || pv === 'reset-sent' ? 'reset' : pv ? (pv === 'sign-up' ? 'sign-up' : 'sign-in') : params.mode === 'sign-up' ? 'sign-up' : 'sign-in')
  const [name, setName] = createSignal('')
  const [email, setEmail] = createSignal(pv ? (pv === 'code' || pv === 'reset-sent' ? 'alex@example.com' : '') : params.email ?? '')
  const [password, setPassword] = createSignal('')
  const [show, setShow] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [sent, setSent] = createSignal(pv === 'reset-sent')
  // Every password sign-in is followed by a code mailed to the address; 'code' is that second screen.
  const [step, setStep] = createSignal<'password' | 'code'>(pv === 'code' ? 'code' : 'password')
  const [code, setCode] = createSignal('')
  const [resent, setResent] = createSignal(false)

  const go = (m: 'sign-in' | 'sign-up' | 'reset') => { setMode(m); setError(''); setSent(false) }
  const done = async () => { await account.refresh(); nav(safeNext(params.next), { replace: true }) }

  const sendCode = async () => {
    const r = await authClient.twoFactor.sendOtp()
    if (r.error) setError(r.error.status === 401 ? 'This sign-in has expired. Enter your password again.' : r.error.message ?? 'Couldn’t send the code.')
    return !r.error
  }
  const verify = async (e: SubmitEvent) => {
    e.preventDefault()
    if (pv) return
    setBusy(true); setError('')
    try {
      const r = await authClient.twoFactor.verifyOtp({ code: code().trim() })
      // INVALID_CODE is a wrong code; a dead one (expired, or three wrong tries) comes back with the service's reason.
      if (r.error) return setError(r.error.code === 'INVALID_CODE' ? 'That code isn’t right. Check the email and try again.' : r.error.message ?? 'Couldn’t check the code.')
      await done()
    } finally {
      setBusy(false)
    }
  }
  const resend = async () => { setError(''); if (pv || await sendCode()) { setResent(true); setCode('') } }

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    // A preview walks to the next screen without asking the auth service anything.
    if (pv) { if (mode() === 'sign-in') { setPassword(''); setStep('code') } else if (mode() === 'reset') setSent(true); return }
    setBusy(true); setError('')
    try {
      if (mode() === 'sign-in') {
        const r = await authClient.signIn.email({ email: email().trim(), password: password() })
        if (r.error) return setError(r.error.status === 401 ? 'That email and password don’t match an account.' : r.error.message ?? 'Couldn’t sign in.')
        setPassword('')
        // The auth service answers a correct password with a challenge, not a session, and keeps the pending sign-in
        // in a short-lived cookie: sending and checking the code need nothing but that cookie.
        if ((r.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
          if (!(await sendCode())) return
          setCode(''); setResent(false); setStep('code')
          return
        }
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

  // The form itself, the same in every layout; the layout (Settings → Brand → Sign-in page) is only what's around it.
  const form = (markClass: string) => (
          <div class="w-full max-w-[26rem] text-center">
            <BrandMark class={markClass} />
            <Show when={step() === 'password'} fallback={<>
              <h1 class="m-0 font-serif text-[2rem] font-normal leading-tight tracking-[-0.01em]">Check your email</h1>
              <p class="m-0 mt-3 text-base text-muted-foreground">We sent a 6-digit code to <span class="font-medium text-foreground">{email()}</span>. Enter it to finish signing in.</p>
              <form onSubmit={verify} class="mt-8 flex flex-col gap-3 text-left">
                <input aria-label="Verification code" class={cx(FIELD, 'h-12 text-center font-mono text-2xl tracking-[0.4em]')} placeholder="000000"
                  inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxLength={6} ref={el => queueMicrotask(() => el.focus())} required
                  value={code()} onInput={e => setCode((e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, 6)))} />
                <Show when={error()}><p class="m-0 text-base text-destructive" role="alert">{error()}</p></Show>
                <Show when={resent() && !error()}><p class="m-0 text-sm text-muted-foreground" role="status">A new code is on its way. Use the newest one.</p></Show>
                <button type="submit" disabled={busy() || code().length !== 6} class={PRIMARY}><Show when={busy()}><Loader class="size-4 animate-spin" /></Show>Verify</button>
              </form>
              <div class="mt-5 flex items-center justify-between">
                <button type="button" class={cx(LINK, 'inline-flex items-center gap-1')} onClick={() => { setStep('password'); setCode(''); setError('') }}><ArrowLeft class="size-3.5" /> Use a different account</button>
                <button type="button" class={LINK} onClick={resend}>Resend code</button>
              </div>
              <p class="m-0 mt-6 text-sm text-faint">In development the code is printed in the auth service’s console.</p>
            </>}>
            <h1 class="m-0 font-serif text-[2rem] font-normal leading-tight tracking-[-0.01em]">
              <Switch>
                <Match when={mode() === 'sign-in'}>Welcome to {productName()}</Match>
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
            </Show>
          </div>
  )

  return (
    <Switch>
      {/* A card in the middle of the canvas, over the theme's backdrop (or the dot clouds, without one). */}
      <Match when={identity().signIn === 'centered'}>
        <div class="backdrop relative isolate grid min-h-svh place-items-center overflow-hidden bg-background px-4 py-12">
          <Show when={theme().backdrop === 'none'}><DotBackdrop /></Show>
          <div class="surface w-full max-w-[30rem] rounded-2xl border px-6 py-10 sm:px-10">{form('mx-auto mb-6 size-12')}</div>
        </div>
      </Match>
      {/* The brand on one half, in its own colour: the mark, the name large, the line under it. */}
      <Match when={identity().signIn === 'brand'}>
        <div class="flex min-h-svh bg-card">
          <aside class="relative m-2.5 hidden flex-col justify-between overflow-hidden rounded-xl bg-indigo-deep p-10 text-white lg:flex lg:w-1/2 lg:shrink-0">
            <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_100%_0%,color-mix(in_oklab,var(--peri)_45%,transparent),transparent_70%),radial-gradient(60%_50%_at_0%_100%,color-mix(in_oklab,var(--highlight)_40%,transparent),transparent_70%)]" />
            <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgb(255_255_255/0.14)_1px,transparent_1.6px)] bg-[length:20px_20px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
            <BrandMark invert class="relative size-14" />
            <div class="relative">
              <p class="m-0 font-serif text-[clamp(2.5rem,5vw,4rem)] leading-[1.02] tracking-[-0.02em]">{productName()}</p>
              <p class="m-0 mt-4 max-w-md text-[1.0625rem] leading-relaxed text-white/75">{identity().tagline ?? SITE.tagline}</p>
            </div>
          </aside>
          <div class="flex flex-1 flex-col px-6"><div class="flex flex-1 items-center justify-center py-12">{form('mx-auto mb-6 size-12 lg:hidden')}</div></div>
        </div>
      </Match>
      {/* The picture on one half, the form on the other: the kit's own sign-in. */}
      <Match when={true}>
        <div class="flex min-h-svh bg-card">
          <aside class="relative m-2.5 hidden overflow-hidden rounded-xl bg-background lg:block lg:w-1/2 lg:shrink-0">
            <LoginPicture />
            <BrandMark class="absolute left-8 top-8 size-16" />
          </aside>
          <div class="flex flex-1 flex-col px-6"><div class="flex flex-1 items-center justify-center py-12">{form('mx-auto mb-6 size-12 lg:hidden')}</div></div>
        </div>
      </Match>
    </Switch>
  )
}
