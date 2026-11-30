// The dashboard SPA, mounted by src/pages/app/[...path].astro under /app. The sign-in pages stand on their own; every
// other route sits behind the Gate (session → organization → shell).
import { lazy, onMount, type ParentProps } from 'solid-js'
import { Navigate, Route, Router } from '@solidjs/router'
import { Empty, buttonClass } from '@base/ui'
import { Gate } from './components/Shell'
import { openSettings } from './stores/settings'
import { Page } from './components/Page'
import SignIn from './routes/SignIn'
import { ResetPassword } from './routes/AuthPages'
import { AcceptInvitation } from './routes/InviteFlow'
import { FloatingGoTo } from './preview/GoTo'

const Overview = lazy(() => import('./routes/Overview'))
const OverviewComponents = lazy(() => import('./routes/OverviewComponents'))
const Inbox = lazy(() => import('./routes/Inbox'))
const Requests = lazy(() => import('./routes/Requests'))
const RequestDetail = lazy(() => import('./routes/RequestDetail'))
const RequestComponents = lazy(() => import('./routes/RequestComponents'))
const Reports = lazy(() => import('./routes/Reports'))
const Logos = lazy(() => import('./routes/Logos'))
const Assistant = lazy(() => import('./routes/Assistant'))
const AssistantComponents = lazy(() => import('./routes/AssistantComponents'))
// Settings is a dialog over the page (components/SettingsDialog.tsx); an old /settings link opens it over Overview.
const settingsAt = (tab: 'account' | 'team') => () => { onMount(() => queueMicrotask(() => openSettings(tab))); return <Navigate href="/" /> }
const Settings = settingsAt('account')
const TeamSettings = settingsAt('team')
const Builder = lazy(() => import('./routes/Builder'))
const People = lazy(() => import('./routes/People'))
const Connections = lazy(() => import('./routes/Connections'))
const Developers = lazy(() => import('./routes/Developers'))
const Admin = lazy(() => import('./routes/Admin'))
// One screen of the sign-in, invitation or onboarding flows with sample details and no session (preview/GoTo.tsx).
const Preview = lazy(() => import('./routes/Preview'))

/** Around every route: the page, and the Go to pill on the pages that have no shell to carry it. */
const Root = (p: ParentProps) => <>{p.children}<FloatingGoTo /></>

const NotFound = () => (
  <Page crumbs={[{ label: 'Not found' }]}>
    <Empty text="There's no page here."><a href="/app" class={buttonClass('outline')}>Back to overview</a></Empty>
  </Page>
)

export default function App() {
  return (
    <Router base="/app" root={Root}>
      <Route path="/sign-in" component={() => <SignIn />} />
      <Route path="/reset-password" component={() => <ResetPassword />} />
      <Route path="/accept-invitation/:id" component={AcceptInvitation} />
      <Route path="/preview/:screen" component={Preview} />
      <Route path="/" component={Gate}>
        <Route path="/" component={Overview} />
        <Route path="/overview/components/:name?" component={OverviewComponents} />
        <Route path="/inbox" component={Inbox} />
        <Route path="/requests" component={Requests} />
        <Route path="/requests/components/:name?" component={RequestComponents} />
        <Route path="/requests/:id" component={RequestDetail} />
        <Route path="/requests/:id/components/:name?" component={RequestComponents} />
        <Route path="/reports" component={Reports} />
        <Route path="/logos" component={Logos} />
        <Route path="/builder" component={Builder} />
        <Route path="/assistant" component={Assistant} />
        <Route path="/assistant/components/:name?" component={AssistantComponents} />
        <Route path="/people" component={People} />
        <Route path="/connections" component={Connections} />
        <Route path="/developers" component={Developers} />
        <Route path="/team" component={TeamSettings} />
        <Route path="/settings" component={Settings} />
        <Route path="/admin" component={Admin} />
        <Route path="*" component={NotFound} />
      </Route>
    </Router>
  )
}
