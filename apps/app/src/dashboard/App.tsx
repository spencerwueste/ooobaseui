// The dashboard SPA, mounted by src/pages/app/[...path].astro under /app. The sign-in pages stand on their own; every
// other route sits behind the Gate (session → organization → shell).
import { lazy } from 'solid-js'
import { Route, Router } from '@solidjs/router'
import { Empty, buttonClass } from '@base/ui'
import { Gate } from './components/Shell'
import { Page } from './components/Page'
import SignIn from './routes/SignIn'
import { AcceptInvitation, ResetPassword } from './routes/AuthPages'

const Overview = lazy(() => import('./routes/Overview'))
const Requests = lazy(() => import('./routes/Requests'))
const RequestDetail = lazy(() => import('./routes/RequestDetail'))
const Reports = lazy(() => import('./routes/Reports'))
const Team = lazy(() => import('./routes/Team'))
const Settings = lazy(() => import('./routes/Settings'))
const Admin = lazy(() => import('./routes/Admin'))

const NotFound = () => (
  <Page crumbs={[{ label: 'Not found' }]}>
    <Empty text="There's no page here."><a href="/app" class={buttonClass('outline')}>Back to overview</a></Empty>
  </Page>
)

export default function App() {
  return (
    <Router base="/app">
      <Route path="/sign-in" component={SignIn} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/accept-invitation/:id" component={AcceptInvitation} />
      <Route path="/" component={Gate}>
        <Route path="/" component={Overview} />
        <Route path="/requests" component={Requests} />
        <Route path="/requests/:id" component={RequestDetail} />
        <Route path="/reports" component={Reports} />
        <Route path="/team" component={Team} />
        <Route path="/settings" component={Settings} />
        <Route path="/admin" component={Admin} />
        <Route path="*" component={NotFound} />
      </Route>
    </Router>
  )
}
