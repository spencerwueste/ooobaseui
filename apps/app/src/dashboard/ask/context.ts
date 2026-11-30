// What "Ask" knows about the thing you pointed at. Elements carry data-ask="<kind>:<id>" (a request row, a title, a
// status, a chart, a stat, a team row); this turns that tag into the real data behind it, read from the stores, so the
// question goes out with numbers and history rather than whatever text happens to be on screen. Highlighted text is a
// context of its own, plus whichever tagged thing (or data-ask-scope, such as the request page) it sits inside.
//
// Nothing here talks to a model yet: `answer` writes a reply from the same data, so the pop-up behaves as it would with
// one. Swap it for a real call and send `ctx.facts` along as the context.
import { fmtDate, fmtMoney } from '@base/ui'
import { requests, stats } from '../stores/requests'
import { STATUS_LABEL, TODAY, type Request } from '../../data/fake'

export type AskKind = 'request' | 'title' | 'status' | 'chart' | 'stat' | 'team' | 'text'
export type AskContext = {
  /** The tag it came from ("status:REQ-1042"), or "text:<n>" for a highlight; picking the same tag twice is a no-op. */
  key: string
  kind: AskKind
  /** What the chip says. */
  label: string
  /** Structured data to send with the question. */
  facts: Record<string, unknown>
  /** Two or three questions that fit this kind of thing. */
  suggestions: string[]
}

const DAY = 86_400_000
const days = (from: string, to = TODAY) => Math.round((to.getTime() - new Date(from).getTime()) / DAY)
const req = (id: string) => requests.find(r => r.id === id)
const short = (s: string, n = 28) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

const requestFacts = (r: Request) => ({
  id: r.id, title: r.title, customer: r.customer, team: r.team, owner: r.owner, amount: r.amount, priority: r.priority,
  status: r.status, created: r.createdAt, due: r.dueAt, notes: r.notes, history: r.history,
})

const STAT_LABEL: Record<string, string> = { open: 'Open requests', overdue: 'Overdue', approvalRate: 'Approval rate', medianDays: 'Median time to decide' }

/** The context for a data-ask tag, or nothing when the tag names something that isn't loaded. */
export function resolve(tag: string): AskContext | undefined {
  const [kind, ...rest] = tag.split(':')
  const id = rest.join(':')
  switch (kind) {
    case 'request': case 'title': {
      const r = req(id)
      if (!r) return
      return { key: tag, kind: kind as AskKind, label: kind === 'title' ? `“${short(r.title)}”` : `${r.id} · ${short(r.title, 20)}`, facts: requestFacts(r),
        suggestions: ['Summarize this request', 'What is it waiting on?', 'Draft an update for the customer'] }
    }
    case 'status': {
      const r = req(id)
      if (!r) return
      return { key: tag, kind: 'status', label: `${r.id} status: ${STATUS_LABEL[r.status].toLowerCase()}`, facts: { ...requestFacts(r), statusSince: r.history.at(-1)?.at },
        suggestions: r.status === 'pending' || r.status === 'submitted' ? ['Why is it stuck?', 'Who needs to act next?'] : ['How did it get here?', 'What happens next?'] }
    }
    case 'chart': {
      if (id === 'weekly') {
        const weekly = stats()?.weekly ?? []
        return { key: tag, kind: 'chart', label: 'Chart: requests per week', facts: { chart: 'Requests created per week', unit: 'requests', points: weekly },
          suggestions: ['Explain the peak', 'Is volume trending up?', 'Compare the last 4 weeks to the 4 before'] }
      }
      if (id === 'diskio') return { key: tag, kind: 'chart', label: 'Chart: disk I/O', facts: { chart: 'Disk I/O, read and write throughput per drive (simulated)' },
        suggestions: ['Which drive is busiest?', 'Is anything unusual?'] }
      return
    }
    case 'stat': {
      const s = stats()?.stats as Record<string, number> | undefined
      if (!s || !(id in s)) return
      const value = id === 'approvalRate' ? `${s[id]}%` : id === 'medianDays' ? `${s[id]}d` : String(s[id])
      return { key: tag, kind: 'stat', label: `${STAT_LABEL[id] ?? id}: ${value}`, facts: { stat: STAT_LABEL[id] ?? id, value: s[id], all: s },
        suggestions: id === 'overdue' ? ['Which ones are overdue?', 'What do they have in common?'] : ['What is behind this number?', 'Is this good or bad?'] }
    }
    case 'team': {
      const mine = requests.filter(r => r.team === id)
      if (!mine.length) return
      return { key: tag, kind: 'team', label: `Team: ${id}`, facts: { team: id, requests: mine.map(requestFacts) },
        suggestions: [`How is ${id} doing?`, `What is ${id} slowest at?`] }
    }
  }
}

let seq = 0
/** Highlighted text, as a context of its own. */
export const textContext = (text: string): AskContext => ({
  key: `text:${++seq}`, kind: 'text', label: `“${short(text.replace(/\s+/g, ' ').trim(), 36)}”`, facts: { selectedText: text },
  suggestions: ['Explain this', 'Rewrite it more clearly', 'Turn it into action items'],
})

/** Suggestions for everything picked together: several of one kind get a question about the set. */
export function suggestionsFor(ctx: AskContext[]): string[] {
  if (!ctx.length) return []
  // Highlighted text is what the question is about; what it sits in is background.
  const text = ctx.find(c => c.kind === 'text')
  if (text) return text.suggestions
  const reqs = ctx.filter(c => c.kind === 'request' || c.kind === 'title' || c.kind === 'status')
  if (reqs.length > 1) return [`What do these ${reqs.length} requests have in common?`, 'Which one should I look at first?', 'Summarize them in a table']
  if (ctx.length > 1) return ['How are these related?', 'Summarize what I picked']
  return ctx[0].suggestions
}

// ---------------------------------------------------------------------------------------------------------------
// A stand-in for the model: a reply worked out from the picked data, so it reads like a real answer.

const asRequest = (c: AskContext) => (c.facts.id ? (c.facts as ReturnType<typeof requestFacts>) : undefined)

function aboutRequest(r: ReturnType<typeof requestFacts>, q: string) {
  const last = r.history.at(-1)
  const age = last ? days(last.at) : 0
  const due = days(r.due)
  const dueText = due > 0 ? `${due} day${due === 1 ? '' : 's'} overdue` : `due ${fmtDate(r.due)}`
  if (/stuck|wait|why|blocked|next|act/i.test(q)) {
    if (r.status === 'pending') return `${r.id} is pending: it has sat ${age} day${age === 1 ? '' : 's'} since “${last?.what}” (${last?.who}). It is ${dueText}. The quickest way forward is for ${r.owner} to answer what ${r.team} asked, then resubmit.`
    if (r.status === 'submitted') return `${r.id} was submitted ${age} day${age === 1 ? '' : 's'} ago and is waiting on ${r.team} to review it. It is ${dueText}, ${r.priority} priority, for ${fmtMoney(r.amount)}.`
    if (r.status === 'draft') return `${r.id} is still a draft: nobody else sees it until ${r.owner} submits it. The last step was “${last?.what}” by ${last?.who}.`
    return `${r.id} is ${STATUS_LABEL[r.status as Request['status']].toLowerCase()}, so nothing is waiting on anyone. The last step was “${last?.what}” by ${last?.who}.`
  }
  if (/draft|update|email|write/i.test(q)) return `Hi ${r.customer} team, a quick update on “${r.title}”: it is currently ${STATUS_LABEL[r.status as Request['status']].toLowerCase()} with ${r.team}${r.status === 'pending' ? ', and we need a little more information from you to finish' : ''}. We expect a decision by ${fmtDate(r.due)}.`
  return `${r.id}, “${r.title}”, is a ${r.priority}-priority request from ${r.customer} for ${fmtMoney(r.amount)}, handled by ${r.team} and owned by ${r.owner}. It is ${STATUS_LABEL[r.status as Request['status']].toLowerCase()} and ${dueText}. ${r.history.length} step${r.history.length === 1 ? '' : 's'} so far; the last was “${last?.what}”.`
}

export function answer(q: string, ctx: AskContext[]): string {
  const reqs = ctx.map(asRequest).filter((r): r is NonNullable<typeof r> => !!r)
  const unique = [...new Map(reqs.map(r => [r.id, r])).values()]
  if (unique.length > 1) {
    const total = unique.reduce((n, r) => n + r.amount, 0)
    const teams = [...new Set(unique.map(r => r.team))]
    const statuses = [...new Set(unique.map(r => STATUS_LABEL[r.status as Request['status']].toLowerCase()))]
    const first = [...unique].sort((a, b) => days(b.due) - days(a.due))[0]
    const late = days(first.due)
    return `These ${unique.length} requests add up to ${fmtMoney(total)}. ${teams.length === 1 ? `All are with ${teams[0]}` : `They are with ${and(teams)}`}, and ${unique.length === 2 ? 'both' : 'they'} are ${statuses.join(' or ')}. Start with ${first.id} (“${short(first.title, 40)}”): ${late > 0 ? `it is ${late} day${late === 1 ? '' : 's'} past due` : `it is due first, on ${fmtDate(first.due)}`}.`
  }
  const text = ctx.find(c => c.kind === 'text')
  const c = ctx.find(x => x.kind !== 'text') ?? ctx[0]
  if (!c) return 'Point at something first: highlight text, or hold ⌥ and click a row, a chart, a stat or a status.'
  if (unique.length === 1 && !(text && /explain|rewrite|action/i.test(q))) return aboutRequest(unique[0], q)
  if (text) {
    const t = String(text.facts.selectedText).trim()
    if (/rewrite|clear/i.test(q)) return `A clearer version: “${t.replace(/\s+/g, ' ').replace(/^./, s => s.toUpperCase()).replace(/[.\s]*$/, '.')}” I kept your meaning and cut it to one sentence.`
    if (/action/i.test(q)) return `Action items from that:\n• Confirm the owner for “${short(t, 40)}”\n• Agree a date to have it done\n• Note the outcome on the request${unique[0] ? ` (${unique[0].id})` : ''}`
    return `“${short(t, 80)}”${unique[0] ? ` — on ${unique[0].id}, ${unique[0].team}` : ''}: this is ${t.split(/\s+/).length < 6 ? 'a short phrase' : 'a note'} about the request. Ask me to rewrite it, check it against the request, or turn it into steps.`
  }
  if (c.kind === 'chart' && Array.isArray(c.facts.points)) {
    const pts = c.facts.points as { week: string; count: number }[]
    if (!pts.length) return 'The chart has not loaded yet.'
    const peak = pts.reduce((a, b) => (b.count > a.count ? b : a))
    const last4 = pts.slice(-4).reduce((n, p) => n + p.count, 0), prev4 = pts.slice(-8, -4).reduce((n, p) => n + p.count, 0)
    const change = prev4 ? Math.round(((last4 - prev4) / prev4) * 100) : 0
    return `The peak was ${peak.count} requests in the week of ${fmtDate(peak.week)}. The last four weeks had ${last4}, against ${prev4} in the four before: ${change === 0 ? 'flat' : `${change > 0 ? 'up' : 'down'} ${Math.abs(change)}%`}. ${change > 10 ? 'Volume is climbing, so review capacity is worth checking.' : 'Nothing out of the ordinary.'}`
  }
  if (c.kind === 'chart') return 'This chart is simulated, so I can only describe it: each line is one drive’s read and write throughput. In a real setup I would point out the busiest drive and any spikes against its usual level.'
  if (c.kind === 'stat') {
    const open = requests.filter(r => r.status === 'submitted' || r.status === 'pending')
    const overdue = open.filter(r => days(r.dueAt) > 0)
    if (/overdue|which/i.test(q) || c.key === 'stat:overdue') return overdue.length ? `${overdue.length} open request${overdue.length === 1 ? ' is' : 's are'} past due: ${overdue.slice(0, 4).map(r => `${r.id} (${r.team}, ${days(r.dueAt)}d)`).join(', ')}${overdue.length > 4 ? ', and more' : ''}. ${overdue.length === 1 ? '' : [...new Set(overdue.map(r => r.team))].length === 1 ? `All are with ${overdue[0].team}.` : 'They are spread across teams.'}` : 'Nothing open is past due.'
    return `${c.label}. Behind it: ${open.length} open requests worth ${fmtMoney(open.reduce((n, r) => n + r.amount, 0))}, ${overdue.length} of them overdue. The team with the most open work is ${mostBy(open, r => r.team) ?? 'none'}.`
  }
  if (c.kind === 'team') {
    const mine = (c.facts.requests as ReturnType<typeof requestFacts>[])
    const open = mine.filter(r => r.status === 'submitted' || r.status === 'pending')
    const decided = mine.filter(r => r.status === 'approved' || r.status === 'rejected')
    const rate = decided.length ? Math.round((decided.filter(r => r.status === 'approved').length / decided.length) * 100) : 0
    return `${c.facts.team} has ${mine.length} requests: ${open.length} open, ${decided.length} decided, approving ${rate}% of those. ${open.filter(r => days(r.due) > 0).length} of the open ones are past due.`
  }
  return `I have ${c.label} in view. Ask me about it.`
}

const and = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

function mostBy<T>(list: T[], key: (t: T) => string) {
  const m = new Map<string, number>()
  for (const t of list) m.set(key(t), (m.get(key(t)) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}
