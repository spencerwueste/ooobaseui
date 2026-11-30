// /app/preview/<id>: one screen of the sign-in, invitation and onboarding flows, drawn with sample details and no
// session, so each can be looked at (and its design worked on) without walking the real flow to reach it. Nothing here
// talks to the auth service: a form that would go on to the next screen goes on to that screen's preview, and one that
// would finish does nothing. The list of ids is preview/screens.ts; the launcher that links here is preview/GoTo.tsx.
import { createEffect, Show, type JSX } from 'solid-js'
import { useNavigate, useParams } from '@solidjs/router'
import { Button } from '@base/ui'
import SignIn from './SignIn'
import { Card, Onboarding, ResetPassword } from './AuthPages'
import { AccountSetup, DoneCard, EXPIRED, InvalidCard, InvitationSignIn, JoinCard, WrongAccountCard } from './InviteFlow'
import PlanOnboarding from './PlanOnboarding'
import { createFlow, leaveFlow } from '../flow'
import { SCREENS } from '../preview/screens'
import { previewSignedIn, setPreviewSignedIn } from '../preview/GoTo'

/**
 * The "Signed in / Signed out" switch says how the sample visitor arrived at the invitation link, and the previews
 * follow the real path (AcceptInvitation) for that visitor:
 *   signed out: You've been invited (or Welcome back) → Verify your email → Join → Almost there → You're all set
 *   signed in:  Join → You're all set (an existing account already has a name and a password)
 * A screen the visitor could never reach moves to where they would be: signed in, the sign-up and code screens and
 * account setup become Join; signed out, the different-account screen (which needs a session) becomes the first step.
 */
const SIGNED_OUT_ONLY = new Set(['invitation', 'invitation-returning', 'invitation-code', 'account-setup'])
const SIGNED_IN_ONLY = new Set(['invitation-wrong-account'])

const SAMPLE = { email: 'alex@example.com', other: 'sam@example.com', organization: 'Acme Inc', inviter: 'Jordan Patel' }

/** `go` moves to another preview screen; `leave` goes to a real dashboard page, as a finished flow would. */
const VIEWS: Record<string, (go: (id: string) => void, leave: (path: string) => void) => JSX.Element> = {
  'sign-in': () => <SignIn preview="sign-in" />,
  'verification-code': () => <SignIn preview="code" />,
  'create-account': () => <SignIn preview="sign-up" />,
  'forgot-password': () => <SignIn preview="reset" />,
  'forgot-password-sent': () => <SignIn preview="reset-sent" />,
  'reset-password': () => <ResetPassword preview="form" />,
  'reset-password-updated': () => <ResetPassword preview="updated" />,
  'reset-password-expired': () => <ResetPassword preview="expired" />,
  'invitation': go => <InvitationSignIn id="" preview="email" onPreviewDone={() => go('invitation-join')} />,
  'invitation-returning': go => <InvitationSignIn id="" preview="returning" onPreviewDone={() => go('invitation-join')} />,
  'invitation-code': go => <InvitationSignIn id="" preview="code" onPreviewDone={() => go('invitation-join')} />,
  'invitation-join': go => <JoinCard organization={SAMPLE.organization} role="member" email={SAMPLE.email} inviter={SAMPLE.inviter} onJoin={() => go(previewSignedIn() ? 'invitation-done' : 'account-setup')} />,
  'account-setup': go => <AccountSetup preview onDone={() => go('invitation-done')} />,
  // Like the real one, the welcome opens the dashboard by itself (signed-out previewers meet the sign-in page there).
  'invitation-done': (_, leave) => <DoneCard organization={SAMPLE.organization} onOpen={() => leave('/')} />,
  'invitation-wrong-account': go => <WrongAccountCard invitedEmail={SAMPLE.email} signedInAs={SAMPLE.other} onSwitch={() => { setPreviewSignedIn(false); go('invitation') }} onStay={() => {}} />,
  'invitation-expired': () => <InvalidCard id="" email={SAMPLE.email} lede={EXPIRED} preview />,
  'create-organization': () => <Onboarding preview />,
  'choose-plan': () => <PlanOnboarding preview="plans" />,
  'checkout': () => <PlanOnboarding preview="checkout" />,
  'welcome': () => <PlanOnboarding preview="welcome" />,
}

export default function Preview() {
  const nav = useNavigate()
  const params = useParams<{ screen: string }>()
  const go = (id: string) => nav(`/preview/${id}`)
  // Moving between screens slides like the real flow; earlier in the launcher's list slides back.
  const screen = createFlow(() => params.screen, { order: SCREENS.map(s => s.id) })
  createEffect(() => {
    const id = params.screen
    if (previewSignedIn() && SIGNED_OUT_ONLY.has(id)) nav('/preview/invitation-join', { replace: true })
    else if (!previewSignedIn() && SIGNED_IN_ONLY.has(id)) nav('/preview/invitation', { replace: true })
  })
  return (
    // Keyed, so two previews of one component (sign in → its code screen) each start from their own state.
    <Show when={screen()} keyed>{id => (
      <Show when={VIEWS[id]} fallback={
        <Card title="There’s no screen here" lede="Open “Go to” at the bottom right to pick one.">
          <Button size="lg" class="w-full" onClick={() => go('sign-in')}>Sign in screen</Button>
        </Card>}>
        {VIEWS[id](go, path => leaveFlow(() => nav(path)))}
      </Show>
    )}</Show>
  )
}
