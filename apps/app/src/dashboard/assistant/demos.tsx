// Every component of the chat kit (@base/ui/ai) with sample data, in one list. Two pages read it: the Assistant chat
// shows a component when its name is typed, and the components page shows them all with a "Test in chat" button.
// Each demo is a small component of its own, so whatever state it needs lives inside it.
import { createSignal, onCleanup, Show, type JSX } from 'solid-js'
import {
  AgentActivity, AgentStatus, ApprovalCard, Attachments, BackgroundInbox, BackgroundRuns, Citations, CodeBlock,
  ConnectionState, ContextBreakdown, CostMeter, DocumentReference, EditMessage, FeedbackDialog, FileDiff, FileTree,
  FollowUp, FollowUpSuggestions, InlineCitation, JobProgress, LinkPreview, Memory, MessageBubble, MessageQueue,
  MessageScroller, ModelPicker, PermissionGrant, PlanApprovalCard, PlanResearchCard, PromptInput, QuotaBanner,
  ReasoningEffort, ReasoningText, ResearchReport, RetrievalChunks, ScheduleCard, SearchResultsTabs, TaskCard,
  ThinkingShimmer, Thread, ThreadContent, ThreadScrollToBottom, TodoList, ToolApproval, ToolError, ToolGroup, ToolResult, ToolTimeline, VoiceInput,
  additionalModels, defaultModels,
  type AgentTodoItem, type AttachmentItem, type BackgroundRun, type ConnectionStatus, type MemoryItem,
  type PlanApprovalStep, type QueuedMessage, type SearchResultItem,
} from '@base/ui/ai'

export type DemoGroup = 'Conversation' | 'Tools and execution' | 'Agent activity' | 'Runs and operations' | 'Rich output'
/** `panel`: in the chat this one opens in a panel on the right, and the reply carries a card that points to it. */
export type Demo = { name: string; group: DemoGroup; about: string; wide?: boolean; panel?: { title: string; meta: string }; render: (p: { fill?: boolean }) => JSX.Element }

const uid = () => Math.random().toString(36).slice(2, 9)
const Note = (p: { children: JSX.Element }) => <p class="m-0 text-xs text-muted-foreground">{p.children}</p>

const SQL = `select team,
       percentile_cont(0.5) within group (order by decided_at - created_at) as median
from requests
where decided_at >= date '2026-11-01'
group by team
order by median desc;`

// ── Conversation ───────────────────────────────────────────────────────────────────────────────────────────────────

function MessageBubbleDemo() {
  return (
    <div class="flex flex-col gap-6">
      <MessageBubble from="user" time="09:41" status="read">Why did approvals slow down in November?</MessageBubble>
      <MessageBubble from="assistant" time="09:42">Legal is where the time goes: 4.1 days against 2.4.</MessageBubble>
      <MessageBubble from="user" time="09:43" status="failed" onRetry={() => {}}>Show me the six slowest</MessageBubble>
      <MessageBubble from="assistant" typing />
    </div>
  )
}

function EditMessageDemo() {
  return <div class="flex justify-end"><EditMessage defaultVersions={['Why are approvals slow?', 'Why did approvals slow down in November?']} /></div>
}

function PromptInputDemo() {
  const [sent, setSent] = createSignal('')
  return (
    <div class="grid gap-2">
      <PromptInput placeholder="Type here, then press Enter…" onSubmit={(v, s) => setSent(`“${v}” to ${s.model}, effort ${s.effort}`)} />
      <Show when={sent()}><Note>Submitted {sent()}</Note></Show>
    </div>
  )
}

function AttachmentsDemo() {
  const [items, setItems] = createSignal<AttachmentItem[]>([
    { id: 'a1', kind: 'pdf', name: 'approval-policy-2026.pdf', size: '184 KB', status: 'ready' },
    { id: 'a2', kind: 'file', name: 'requests-november.csv', size: '42 KB', status: 'uploading', progress: 64 },
    { id: 'a3', kind: 'document', name: 'vendor-quotes.docx', size: '1.2 MB', status: 'error' },
  ])
  return <Attachments items={items()} onRemove={id => setItems(i => i.filter(x => x.id !== id))} onRetry={id => setItems(i => i.map(x => (x.id === id ? { ...x, status: 'ready' } : x)))} />
}

function ModelPickerDemo() {
  const [model, setModel] = createSignal(defaultModels[0]?.id)
  return <ModelPicker models={defaultModels} moreModels={additionalModels} value={model()} onValueChange={setModel} />
}

function VoiceInputDemo() {
  const [recording, setRecording] = createSignal(false)
  return (
    <VoiceInput recording={recording()} onRecordingChange={setRecording} duration={recording() ? '00:07' : '00:00'}
      transcript={recording() ? 'Which Legal requests waited longest' : undefined} onCancel={() => setRecording(false)} onSend={() => setRecording(false)} />
  )
}

function FollowUpDemo() {
  const [picked, setPicked] = createSignal<string>()
  return (
    <FollowUp selectedId={picked()} onSelect={i => setPicked(i.id)} items={[
      { id: 'f1', label: 'Which Legal requests waited longest?' },
      { id: 'f2', label: 'How much budget is tied up in open requests?' },
      { id: 'f3', label: 'Draft an email announcing the change' },
    ]} />
  )
}

function FollowUpSuggestionsDemo() {
  const [chosen, setChosen] = createSignal('')
  return (
    <div class="grid gap-2">
      <FollowUpSuggestions title="What would you like to do next?" onSelect={(id, value) => setChosen(value || id)} items={[
        { id: 'Draft the announcement email', label: 'Draft the announcement email' },
        { id: 'Show the budget tied up in open requests', label: 'Show the budget tied up in open requests' },
        { id: 'custom', label: 'Something else', custom: true, placeholder: 'Tell the assistant what to do' },
      ]} />
      <Show when={chosen()}><Note>Chose: {chosen()}</Note></Show>
    </div>
  )
}

function MessageQueueDemo() {
  const [items, setItems] = createSignal<QueuedMessage[]>([
    { id: 'q1', content: 'And the budget tied up in open requests?', status: 'queued' },
    { id: 'q2', content: 'Then draft the announcement email', status: 'queued', attachments: 1 },
    { id: 'q3', content: 'Schedule a weekly digest', status: 'queued' },
  ])
  return (
    <MessageQueue items={items()} onReorder={setItems} onRemove={id => setItems(q => q.filter(i => i.id !== id))}
      onSendNow={id => setItems(q => q.filter(i => i.id !== id))} onMoveToTop={id => setItems(q => [...q.filter(i => i.id === id), ...q.filter(i => i.id !== id)])} />
  )
}

function MessageScrollerDemo() {
  const [active, setActive] = createSignal('q1')
  return (
    <MessageScroller activeId={active()} onMessageSelect={m => setActive(m.id)} messages={[
      { id: 'q1', from: 'user', content: 'Why did approvals slow down in November?' },
      { id: 'a1', from: 'assistant', content: 'Legal is where the time goes: 4.1 days against 2.4.' },
      { id: 'q2', from: 'user', content: 'Draft a plan to fix it, and show your work.' },
      { id: 'a2', from: 'assistant', content: 'A plan, the tools it ran, and what needs your approval.' },
      { id: 'q3', from: 'user', content: 'Which Legal requests waited longest?' },
      { id: 'a3', from: 'assistant', content: 'Six of them sat for more than five days before review.' },
    ]} />
  )
}

function ThreadDemo() {
  const [n, setN] = createSignal(8)
  const lines = [
    'Why did approvals slow down in November?', 'Legal is where the time goes: 4.1 days against 2.4.',
    'Which requests waited longest?', 'Six of them sat for more than five days before review.',
    'What would fix it?', 'Routing incomplete requests back on day one recovers about a day and a half.',
    'Can you draft that rule?', 'Drafted. It needs your approval before it takes effect.',
    'Approve it.', 'Done. The new rule starts with tomorrow’s requests.',
  ]
  return (
    <div class="flex flex-col gap-2">
      <Thread class="h-64 rounded-lg border border-border">
        <ThreadContent class="px-4 py-4">
          {Array.from({ length: n() }, (_, i) => (
            <MessageBubble from={i % 2 ? 'assistant' : 'user'} class={i % 2 ? 'max-w-full!' : undefined}>{lines[i % lines.length]}</MessageBubble>
          ))}
        </ThreadContent>
        <ThreadScrollToBottom />
      </Thread>
      <div class="flex items-center gap-3">
        <button type="button" class="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted" onClick={() => setN(n() + 1)}>Add a message</button>
        <Note>Scroll up and the thread stays put; scroll back down and it follows new messages.</Note>
      </div>
    </div>
  )
}

// ── Tools and execution ────────────────────────────────────────────────────────────────────────────────────────────

function TodoListDemo() {
  const [todos, setTodos] = createSignal<AgentTodoItem[]>([
    { id: 't1', label: 'Load November requests', status: 'complete', detail: '42 requests, 31 decided' },
    { id: 't2', label: 'Measure time spent waiting on information', status: 'complete' },
    { id: 't3', label: 'Compare teams', status: 'in-progress', detail: 'Legal, Finance, People, IT, Operations' },
    { id: 't4', label: 'Draft the routing rule', status: 'pending' },
  ])
  return <TodoList title="Plan" items={todos()} onItemToggle={id => setTodos(t => t.map(i => (i.id === id ? { ...i, status: i.status === 'complete' ? 'pending' : 'complete' } : i)))} />
}

const CodeBlockDemo = () => <CodeBlock filename="median-by-team.sql" language="sql" code={SQL} highlightLines={[2]} />

function ApprovalCardDemo() {
  const [status, setStatus] = createSignal<'approved' | 'denied' | 'pending'>('pending')
  return (
    <ApprovalCard title="Turn on same-day returns for Legal?" description="Incomplete requests go back to their owner the day they arrive. You can turn this off in Settings."
      status={status()} onDecision={v => setStatus(/^approve/.test(v) ? 'approved' : 'denied')} />
  )
}

const FileDiffDemo = () => (
  <FileDiff filename="apps/app/src/data/routing-rule.ts" additions={3} deletions={1} lines={[
    { type: 'context', oldNumber: 11, newNumber: 11, content: 'export function route(r: Request) {' },
    { type: 'deletion', oldNumber: 12, content: "  return r.missing.length ? 'pending' : 'review'" },
    { type: 'addition', newNumber: 12, content: '  // Send incomplete requests back the same day, with what is missing.' },
    { type: 'addition', newNumber: 13, content: "  if (r.missing.length) return { to: r.owner, status: 'returned', missing: r.missing }" },
    { type: 'addition', newNumber: 14, content: "  return { to: r.team, status: 'review' }" },
    { type: 'context', oldNumber: 13, newNumber: 15, content: '}' },
  ]} />
)

const ToolResultDemo = () => (
  <ToolResult name="sql.query" summary="Median time to decide by team" duration="1.1s" status="complete" defaultOpen copyText={SQL}
    input={<pre class="m-0 whitespace-pre-wrap font-mono text-xs">{SQL}</pre>}
    output={<pre class="m-0 whitespace-pre-wrap font-mono text-xs">{'Legal     4.1 days\nFinance   2.6 days\nPeople    1.9 days\nIT        1.7 days'}</pre>} />
)

function ToolApprovalDemo() {
  const [answer, setAnswer] = createSignal('')
  return (
    <Show when={!answer()} fallback={<Note>Tool {answer()}. <button type="button" class="text-primary underline" onClick={() => setAnswer('')}>Ask again</button></Note>}>
      <ToolApproval tool="requests.update" description="Mark the 6 Legal requests that are missing a cost centre as returned to their owners."
        command="requests.update({ team: 'Legal', missing: 'cost_centre' }, { status: 'returned' })" scope="6 requests in Acme Inc"
        onAllow={always => setAnswer(always ? 'always allowed' : 'allowed once')} onDeny={() => setAnswer('denied')} />
    </Show>
  )
}

const ToolErrorDemo = () => (
  <ToolError tool="Vendor API" code="ETIMEDOUT" attempts={2} message="The vendor list did not answer within 10 seconds, so 3 requests could not be matched to a vendor." onRetry={() => {}} onFix={() => {}} />
)

const AgentStatusDemo = () => (
  <AgentStatus title="Comparing teams" detail="Step 3 of 4" tasks={[
    { id: 'k1', label: 'Legal', status: 'complete' }, { id: 'k2', label: 'Finance', status: 'running' }, { id: 'k3', label: 'People', status: 'pending' },
  ]} />
)

const TaskCardDemo = () => (
  <TaskCard title="Backfill the 6 open Legal requests" agent="Requests agent" status="running" description="Returning each to its owner with the missing fields listed." duration="0:42" onOpen={() => {}} />
)

const ToolGroupDemo = () => (
  <ToolGroup title="Ran 3 queries" duration="1.8s" defaultOpen defaultExpandedIds={['g1']} items={[
    { id: 'g1', kind: 'command', name: 'sql: median time to decide by team', status: 'complete', outputLanguage: 'json', output: '[\n  { "team": "Legal", "median_days": 4.1 },\n  { "team": "Finance", "median_days": 2.6 },\n  { "team": "People", "median_days": 1.9 }\n]' },
    { id: 'g2', kind: 'file', name: 'read approval-policy-2026.pdf', status: 'complete' },
    { id: 'g3', kind: 'tool', name: 'requests.history(status = "pending")', status: 'running' },
  ]} />
)

// ── Agent activity ─────────────────────────────────────────────────────────────────────────────────────────────────

const AgentActivityDemo = () => (
  <AgentActivity items={[
    { id: 'x1', label: 'Read the requests table', status: 'complete', detail: '42 rows for November', sources: [{ id: 'q1', label: 'requests' }, { id: 'q2', label: 'history' }] },
    { id: 'x2', label: 'Grouped time to decide by team', status: 'complete', detail: 'Median and 90th percentile' },
    { id: 'x3', label: 'Checking the approval policy', status: 'running', sources: [{ id: 'q3', label: 'approval-policy-2026.pdf' }] },
    { id: 'x4', label: 'Write up the findings', status: 'waiting' },
  ]} />
)

const ReasoningTextDemo = () => (
  <ReasoningText class="min-h-0!" defaultOpen sentences={[
    'The question is about time to decide, so I need decided requests with both timestamps.',
    'November has 31 decided requests across five teams.',
    'Legal stands out: its median is well above the others.',
    'Most of its time is spent in “pending”, waiting on more information.',
    'So the delay is in intake, not in the review itself.',
  ]} />
)

const ThinkingShimmerDemo = () => <ThinkingShimmer />

// ── Runs and operations ────────────────────────────────────────────────────────────────────────────────────────────

const ToolTimelineDemo = () => (
  <ToolTimeline title="What ran" summary="4 steps · 6.2s" defaultOpenId="l2" items={[
    { id: 'l1', verb: 'Read', target: 'requests', status: 'complete', time: '0.4s' },
    { id: 'l2', verb: 'Ran', target: 'median by team', status: 'complete', time: '1.1s', input: SQL, output: 'Legal 4.1d · Finance 2.6d · People 1.9d' },
    { id: 'l3', verb: 'Searched', target: 'approval cycle time benchmarks', status: 'running', detail: '7 results so far' },
    { id: 'l4', verb: 'Write', target: 'routing-rule.ts', status: 'pending' },
  ]} />
)

const QuotaBannerDemo = () => <QuotaBanner used={412} limit={500} resetsAt="Dec 1" onUpgrade={() => {}} />

function ConnectionStateDemo() {
  const [conn, setConn] = createSignal<ConnectionStatus>('connected')
  const timers: ReturnType<typeof setTimeout>[] = []
  onCleanup(() => timers.forEach(clearTimeout))
  const retry = () => { setConn('reconnecting'); timers.push(setTimeout(() => setConn('reconnected'), 1500), setTimeout(() => setConn('connected'), 3500)) }
  return (
    <div>
      <ConnectionState state={conn()} attempt={1} maxAttempts={5} retryIn={8} detail="Streaming from the model" onRetry={retry} events={[
        { id: 'e1', label: 'Connected', state: 'connected', time: '09:40' },
        { id: 'e2', label: 'Network dropped', state: 'offline', time: '09:43' },
        { id: 'e3', label: 'Back online', state: 'reconnected', time: '09:43' },
      ]} />
      <button type="button" class="mt-3 text-xs text-primary underline-offset-2 hover:underline" onClick={() => setConn(c => (c === 'offline' ? 'connected' : 'offline'))}>
        {conn() === 'offline' ? 'Simulate coming back' : 'Simulate going offline'}
      </button>
    </div>
  )
}

const CostMeterDemo = () => (
  <CostMeter budget={5} items={[
    { id: 'o1', label: 'Reasoning', cost: 0.84, tokens: 28000 },
    { id: 'o2', label: 'Tool calls', cost: 0.37, tokens: 12400 },
    { id: 'o3', label: 'Reply', cost: 0.21, tokens: 6900 },
  ]} />
)

function ContextBreakdownDemo() {
  const [compacting, setCompacting] = createSignal(false)
  let t: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(t))
  return (
    <ContextBreakdown limit={200000} compacting={compacting()} onCompact={() => { setCompacting(true); t = setTimeout(() => setCompacting(false), 2000) }} segments={[
      { id: 'c1', label: 'System and tools', tokens: 18400 },
      { id: 'c2', label: 'Conversation', tokens: 61200 },
      { id: 'c3', label: 'Files', tokens: 47300 },
      { id: 'c4', label: 'Tool results', tokens: 39800 },
    ]} />
  )
}

function ReasoningEffortDemo() {
  const [effort, setEffort] = createSignal(2)
  return <ReasoningEffort value={effort()} onChange={setEffort} />
}

function PlanApprovalCardDemo() {
  const [steps, setSteps] = createSignal<PlanApprovalStep[]>([
    { id: 's1', label: 'Pull every request decided in November with its timestamps' },
    { id: 's2', label: 'Split time to decide into waiting-on-info and in-review' },
    { id: 's3', label: 'Compare Legal against the other teams' },
    { id: 's4', label: 'Draft a same-day return rule and estimate its effect' },
  ])
  return <PlanApprovalCard title="Find where Legal's time goes and propose a fix" steps={steps()} onStepsChange={setSteps} countdownSeconds={42} />
}

const PlanResearchCardDemo = () => (
  <PlanResearchCard title="Researching approval cycle times" progress={58} searchCount={7} statusText="Reading opsreview.example"
    steps={[{ id: 'p1', label: 'Internal data', status: 'complete' }, { id: 'p2', label: 'Industry benchmarks', status: 'running' }, { id: 'p3', label: 'Write-up', status: 'pending' }]} />
)

function JobProgressDemo() {
  const [paused, setPaused] = createSignal(false)
  return (
    <JobProgress title="Recomputing November figures" eta="about 20s" paused={paused()} onPausedChange={setPaused} onCancel={() => {}} stages={[
      { id: 'j1', label: 'Load requests', status: 'complete', duration: '0.4s' },
      { id: 'j2', label: 'Apply the new rule', status: 'running', progress: 0.55, detail: '17 of 31' },
      { id: 'j3', label: 'Write the report', status: 'pending' },
    ]} />
  )
}

function BackgroundRunsDemo() {
  const [runs, setRuns] = createSignal<BackgroundRun[]>([
    { id: 'r1', label: 'Weekly approvals digest', status: 'running', progress: 62, detail: 'Summarising 42 requests', updatedAt: 'now' },
    { id: 'r2', label: 'Re-index policy documents', status: 'queued', updatedAt: '2m' },
    { id: 'r3', label: 'Export November to CSV', status: 'complete', detail: '42 rows', updatedAt: '9m' },
    { id: 'r4', label: 'Sync vendor list', status: 'failed', detail: 'Vendor API timed out', updatedAt: '14m' },
  ])
  return <BackgroundRuns items={runs()} onCancel={id => setRuns(r => r.filter(i => i.id !== id))} />
}

const BackgroundInboxDemo = () => (
  <BackgroundInbox items={[
    { id: 'b1', title: 'Digest is ready to review', status: 'ready', time: '2m', detail: '3 teams above target' },
    { id: 'b2', title: 'Policy re-index', status: 'running', time: 'now' },
    { id: 'b3', title: 'Vendor sync needs a new key', status: 'waiting', time: '14m' },
  ]} />
)

function MemoryDemo() {
  const [memory, setMemory] = createSignal<MemoryItem[]>([
    { id: 'm1', category: 'Preference', value: 'Summaries first, tables after' },
    { id: 'm2', category: 'Workspace', value: 'Fiscal year starts in February' },
    { id: 'm3', category: 'Role', value: 'Approves requests for Operations' },
  ])
  return <Memory items={memory()} onRemove={id => setMemory(m => m.filter(i => i.id !== id))} onAdd={() => setMemory(m => [...m, { id: uid(), category: 'Note', value: 'Prefers Monday digests' }])} />
}

function PermissionGrantDemo() {
  const [answer, setAnswer] = createSignal('')
  return (
    <Show when={!answer()} fallback={<Note>Access {answer()}. <button type="button" class="text-primary underline" onClick={() => setAnswer('')}>Ask again</button></Note>}>
      <PermissionGrant capability="Edit requests in Legal" description="Lets the assistant change the status of requests owned by the Legal team."
        scope={[<>Requests where <code>team = "Legal"</code></>, <>The <code>status</code> and <code>notes</code> fields</>]}
        restrictions={[<>Cannot approve or reject</>, <>Cannot change amounts</>]}
        onGrant={() => setAnswer('granted for this session')} onDeny={() => setAnswer('denied')} />
    </Show>
  )
}

function ScheduleCardDemo() {
  const [status, setStatus] = createSignal<'active' | 'paused'>('active')
  return (
    <ScheduleCard title="Weekly approvals digest" description="Median time to decide by team, and anything pending for more than three days."
      schedule="Every Monday at 9:00" nextRun="Mon, Nov 30 · 9:00" timezone="Pacific" status={status()} onToggle={() => setStatus(s => (s === 'active' ? 'paused' : 'active'))} onEdit={() => {}} />
  )
}

function FeedbackDialogDemo() {
  const [sent, setSent] = createSignal('')
  return (
    <div class="grid gap-2">
      <FeedbackDialog reasons={['Not accurate', 'Missing detail', 'Too long', 'Wrong tone']} onSubmit={f => setSent(f.reason || f.comment || 'no reason given')} />
      <Show when={sent()}><Note>Feedback sent: {sent()}</Note></Show>
    </div>
  )
}

// ── Rich output ────────────────────────────────────────────────────────────────────────────────────────────────────

const CitationsDemo = () => (
  <Citations defaultOpen items={[
    { id: 'c1', title: 'Requests, November 2026', domain: 'base.app', url: '/app/requests', description: 'Every request with its status history.' },
    { id: 'c2', title: 'Approval policy 2026', domain: 'docs.base.app', url: '/docs', description: 'What a request must carry before review.' },
    { id: 'c3', title: 'Reports: by team', domain: 'base.app', url: '/app/reports', description: 'Counts and totals per team.' },
  ]} />
)

function InlineCitationDemo() {
  const [open, setOpen] = createSignal<number | null>(null)
  return (
    <p class="m-0 text-sm leading-6">
      Legal's median time to decide was 4.1 days in November
      <InlineCitation index={1} title="Requests, November 2026" source="requests table" excerpt="31 decided requests; Legal median 4.1 days, overall 2.4."
        open={open() === 1} onOpenChange={o => setOpen(o ? 1 : null)} />, and the policy already says incomplete requests go back to their owner
      <InlineCitation index={2} title="Approval policy 2026" source="approval-policy-2026.pdf" excerpt="A request missing a cost centre or a signed quote is returned to its owner."
        open={open() === 2} onOpenChange={o => setOpen(o ? 2 : null)} />.
    </p>
  )
}

const RetrievalChunksDemo = () => (
  <RetrievalChunks query="incomplete request returned to owner" highlight={['returned', 'owner', 'incomplete']} items={[
    { id: 'h1', source: 'approval-policy-2026.pdf', location: 'p. 4', score: 0.92, content: 'An incomplete request is returned to its owner with the missing fields listed; review starts when it comes back.' },
    { id: 'h2', source: 'handbook/intake.md', location: '§2', score: 0.81, content: 'The owner is whoever raised the request. They are told the same day when something is missing.' },
    { id: 'h3', source: 'requests-november.csv', location: 'rows 12–18', score: 0.64, content: 'Six Legal requests were pending for more than five days before any reviewer opened them.' },
  ]} />
)

const DocumentReferenceDemo = () => (
  <DocumentReference title="Approval policy 2026" label="Policy" location="Page 4, “Incomplete requests”" metadata="PDF · 12 pages · updated Oct 2026"
    excerpt="An incomplete request is returned to its owner with the missing fields listed." onOpen={() => {}} />
)

const LinkPreviewDemo = () => (
  <LinkPreview title="Cutting approval cycle time" siteName="Ops Review" url="https://opsreview.example/cycle-time"
    description="Why returning incomplete requests on day one beats adding reviewers, with figures from 60 teams." />
)

const FileTreeDemo = () => (
  <FileTree title="Workspace" defaultSelectedId="t3" items={[
    { id: 't1', kind: 'folder', name: 'data', expanded: true },
    { id: 't2', kind: 'file', name: 'requests-november.csv', depth: 1 },
    { id: 't3', kind: 'file', name: 'routing-rule.ts', depth: 1, status: 'modified' },
    { id: 't4', kind: 'folder', name: 'reports', expanded: true },
    { id: 't5', kind: 'file', name: 'november.md', depth: 1, status: 'added' },
    { id: 't6', kind: 'file', name: 'october-draft.md', depth: 1, status: 'deleted' },
  ]} />
)

function SearchResultsTabsDemo() {
  const [tab, setTab] = createSignal<SearchResultItem['type']>('web')
  return (
    <SearchResultsTabs query="approval cycle time benchmarks" showTabs activeType={tab()} onActiveTypeChange={setTab} items={[
      { id: 'w1', type: 'web', title: 'Cutting approval cycle time: return incomplete requests early', source: 'opsreview.example', url: 'https://opsreview.example/cycle-time', description: 'Teams that send incomplete requests back on day one decide 30–40% faster.', publishedLabel: 'Mar 2026' },
      { id: 'w2', type: 'web', title: 'What a good intake form asks for', source: 'handbook.example', url: 'https://handbook.example/intake', description: 'Five fields that remove most back-and-forth before review starts.' },
      { id: 'n1', type: 'news', title: 'Procurement teams adopt same-day triage', source: 'Workflow Weekly', url: 'https://weekly.example/triage', publishedLabel: '2 days ago', description: 'A survey of 200 operations leads on how they route requests.' },
      { id: 'n2', type: 'news', title: 'Legal review backlogs grow at mid-size firms', source: 'Counsel Daily', url: 'https://counsel.example/backlogs', publishedLabel: 'Last week' },
    ]} />
  )
}

const ResearchReportDemo = (p: { fill?: boolean }) => (
  <ResearchReport fill={p.fill} title="Why Legal approvals take longer" generatedAt="Nov 25, 2026"
    summary="Legal's median time to decide was 4.1 days in November against 2.4 overall. Most of the gap is requests waiting for missing details, not review itself."
    sections={[
      { id: 's1', title: 'What the data shows', content: <p class="m-0">Of 31 requests decided in November, 13 were Legal's. Six of those sat in “pending” for more than five days before a reviewer opened them.</p> },
      { id: 's2', title: 'Where the time goes', content: <p class="m-0">Splitting time to decide into waiting-on-information and in-review puts about 60% of Legal's time in the first.</p> },
      { id: 's3', title: 'What to change', content: <p class="m-0">Return incomplete requests to their owner the day they arrive, with the missing fields listed. November's median would have been about 2.6 days.</p> },
    ]}
    sources={[{ id: 'r1', label: 'Requests, November 2026' }, { id: 'r2', label: 'Approval policy 2026' }, { id: 'r3', label: 'Ops Review: cycle time' }]} />
)

// ── The list ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const GROUPS: DemoGroup[] = ['Conversation', 'Tools and execution', 'Agent activity', 'Runs and operations', 'Rich output']

export const DEMOS: Demo[] = [
  { name: 'MessageBubble', group: 'Conversation', about: 'One message: yours, the assistant’s or the system’s, with time, delivery status and a typing state.', render: MessageBubbleDemo },
  { name: 'EditMessage', group: 'Conversation', about: 'A sent message you can edit, keeping its earlier versions to step through.', render: EditMessageDemo },
  { name: 'PromptInput', group: 'Conversation', about: 'The composer: text, a tools menu, the model picker and send.', render: PromptInputDemo },
  { name: 'Attachments', group: 'Conversation', about: 'Files on a message: ready, uploading or failed, each removable.', render: AttachmentsDemo },
  { name: 'ModelPicker', group: 'Conversation', about: 'Choose a model and how hard it should think. Also built into the prompt box.', render: ModelPickerDemo },
  { name: 'VoiceInput', group: 'Conversation', about: 'Dictate instead of typing: a microphone, a waveform and the transcript so far.', render: VoiceInputDemo },
  { name: 'FollowUp', group: 'Conversation', about: 'Next questions under a reply; press 1 to 3 to pick one.', render: FollowUpDemo },
  { name: 'FollowUpSuggestions', group: 'Conversation', about: 'A short list of next steps to choose from, with room to write your own.', render: FollowUpSuggestionsDemo },
  { name: 'MessageQueue', group: 'Conversation', about: 'Messages waiting while a reply is on its way: reorder, send now or remove.', render: MessageQueueDemo },
  { name: 'Thread', group: 'Conversation', about: 'The scrolling message list: sticks to the newest message, lets go when you scroll up, with a jump-to-latest button.', render: ThreadDemo },
  { name: 'MessageScroller', group: 'Conversation', about: 'A long thread in miniature: one tick per message, a preview on hover.', render: MessageScrollerDemo },

  { name: 'TodoList', group: 'Tools and execution', about: 'The assistant’s plan as a checklist that fills in as it works.', render: TodoListDemo },
  { name: 'CodeBlock', group: 'Tools and execution', about: 'Code with a filename, line numbers, highlighted lines and copy.', render: CodeBlockDemo },
  { name: 'ApprovalCard', group: 'Tools and execution', about: 'A decision the assistant needs from you before it goes on.', render: ApprovalCardDemo },
  { name: 'FileDiff', group: 'Tools and execution', about: 'What changed in a file, line by line, with a “viewed” tick.', render: FileDiffDemo },
  { name: 'ToolResult', group: 'Tools and execution', about: 'One tool call: what went in, what came back, how long it took.', render: ToolResultDemo },
  { name: 'ToolApproval', group: 'Tools and execution', about: 'Asks before running a tool: allow once, always, or deny.', render: ToolApprovalDemo },
  { name: 'ToolError', group: 'Tools and execution', about: 'A tool call that failed, with what went wrong and ways to recover.', render: ToolErrorDemo },
  { name: 'AgentStatus', group: 'Tools and execution', about: 'What the assistant is doing right now, and its sub-tasks.', render: AgentStatusDemo },
  { name: 'TaskCard', group: 'Tools and execution', about: 'A piece of work handed to another agent, and where it stands.', render: TaskCardDemo },
  { name: 'ToolGroup', group: 'Tools and execution', about: 'Several tool calls folded into one row that opens to show each.', render: ToolGroupDemo },

  { name: 'AgentActivity', group: 'Agent activity', about: 'A running log of steps, each with the sources it touched.', render: AgentActivityDemo },
  { name: 'ReasoningText', group: 'Agent activity', about: 'The assistant’s thinking, revealed a sentence at a time, then folded away.', render: ReasoningTextDemo },
  { name: 'ThinkingShimmer', group: 'Agent activity', about: 'A quiet “thinking” line for the wait before a reply starts.', render: ThinkingShimmerDemo },

  { name: 'ToolTimeline', group: 'Runs and operations', about: 'Every step of a run in order, with inputs and outputs on demand.', render: ToolTimelineDemo },
  { name: 'QuotaBanner', group: 'Runs and operations', about: 'How much of the plan’s allowance is used, and when it resets.', render: QuotaBannerDemo },
  { name: 'BackgroundRuns', group: 'Runs and operations', about: 'Work going on behind the conversation. Stop a running one with two clicks.', render: BackgroundRunsDemo },
  { name: 'BackgroundInbox', group: 'Runs and operations', about: 'Finished and waiting background work that wants your attention.', render: BackgroundInboxDemo },
  { name: 'JobProgress', group: 'Runs and operations', about: 'A long job in stages, with pause and cancel.', render: JobProgressDemo },
  { name: 'ConnectionState', group: 'Runs and operations', about: 'Whether the stream to the model is up, with retries and a log.', render: ConnectionStateDemo },
  { name: 'CostMeter', group: 'Runs and operations', about: 'What a run has cost so far, against a budget.', render: CostMeterDemo },
  { name: 'ContextBreakdown', group: 'Runs and operations', about: 'What is filling the context window, and a way to compact it.', render: ContextBreakdownDemo },
  { name: 'Memory', group: 'Runs and operations', about: 'What the assistant remembers about you. Forget one and you get a moment to undo.', render: MemoryDemo },
  { name: 'PermissionGrant', group: 'Runs and operations', about: 'A standing permission: what it covers, what it never does, for how long.', render: PermissionGrantDemo },
  { name: 'ReasoningEffort', group: 'Runs and operations', about: 'A slider for how long the model thinks before it answers.', render: ReasoningEffortDemo },
  { name: 'PlanApprovalCard', group: 'Runs and operations', about: 'A plan you can edit step by step before the assistant starts.', render: PlanApprovalCardDemo },
  { name: 'PlanResearchCard', group: 'Runs and operations', about: 'A research run in progress: its steps, searches so far, and stop.', render: PlanResearchCardDemo },
  { name: 'ScheduleCard', group: 'Runs and operations', about: 'A recurring task: when it runs next, with pause and edit.', render: ScheduleCardDemo },
  { name: 'FeedbackDialog', group: 'Runs and operations', about: 'Copy, thumbs up or down, and a short form for what could be better.', render: FeedbackDialogDemo },

  { name: 'Citations', group: 'Rich output', about: 'The sources behind a reply, folded into one row.', render: CitationsDemo },
  { name: 'InlineCitation', group: 'Rich output', about: 'A numbered marker in the text that opens its source.', render: InlineCitationDemo },
  { name: 'RetrievalChunks', group: 'Rich output', about: 'The passages a search pulled in, ranked, with the matching words marked.', render: RetrievalChunksDemo },
  { name: 'DocumentReference', group: 'Rich output', about: 'A pointer to one place in one document, with the quoted line.', render: DocumentReferenceDemo },
  { name: 'LinkPreview', group: 'Rich output', about: 'A link shown as a card: site, title and a line about it.', render: LinkPreviewDemo },
  { name: 'FileTree', group: 'Rich output', about: 'Files a run read or changed. Arrow keys move through it.', render: FileTreeDemo },
  { name: 'SearchResultsTabs', group: 'Rich output', about: 'Web search results, split into tabs by kind.', render: SearchResultsTabsDemo },
  { name: 'ResearchReport', group: 'Rich output', about: 'A long answer laid out as a document, with a contents list and sources.', wide: true,
    panel: { title: 'Why Legal approvals take longer', meta: 'Research report · 3 sections · 3 sources' }, render: ResearchReportDemo },
]

/** The prompt "Test in chat" sends, and one of the things the chat understands. */
export const promptFor = (name: string) => `Show me the ${name} component`

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
/** Which components a message names, in the order named. Spaces and case don't matter ("tool result" finds
 *  ToolResult); longer names are matched first so "FollowUpSuggestions" isn't also read as "FollowUp". */
export function demosNamedIn(text: string): Demo[] {
  let hay = squash(text)
  const found: { at: number; demo: Demo }[] = []
  for (const demo of [...DEMOS].sort((a, b) => b.name.length - a.name.length)) {
    const key = squash(demo.name), at = hay.indexOf(key)
    if (at < 0) continue
    found.push({ at, demo })
    hay = hay.slice(0, at) + ' '.repeat(key.length) + hay.slice(at + key.length)
  }
  return found.sort((a, b) => a.at - b.at).map(f => f.demo)
}
export const demoByName = (name: string) => DEMOS.find(d => d.name === name)
