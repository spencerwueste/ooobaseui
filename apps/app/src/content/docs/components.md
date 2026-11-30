---
title: Components
description: The shared Solid kit in @base/ui.
order: 2
---

Import from `@base/ui` in either app:

```tsx
import { Button, Card, Badge, Table, TH, TR, TD } from '@base/ui'
```

## What's in the kit

Every component below is also on the [live gallery](/docs/components/gallery), working, with sample data and a link to
where the dashboard uses it. Click a name to jump to its demo.

| Component | Use it for |
| --- | --- |
| [`Button`](/docs/components/gallery/button), [`ButtonLink`](/docs/components/gallery/button-link) | Actions; `variant` is `primary`, `outline`, `ghost` or `danger` |
| [`Card`](/docs/components/gallery/card) (`Sheet`), [`Section`](/docs/components/gallery/section), [`Part`](/docs/components/gallery/part), [`Stat`](/docs/components/gallery/stat), [`Scorecard`](/docs/components/gallery/scorecard), [`Eyebrow`](/docs/components/gallery/eyebrow), [`Empty`](/docs/components/gallery/empty) | Surfaces, titled blocks, long-form steps, figure tiles, a customer × team status grid, empty states |
| [`Badge`](/docs/components/gallery/badge), [`Count`](/docs/components/gallery/count) | Status chips (with a `tone` and optional icon), list counts |
| [`Input`](/docs/components/gallery/input), [`Textarea`](/docs/components/gallery/textarea), [`Field`](/docs/components/gallery/field), [`Row`](/docs/components/gallery/row) | Forms; `Row` is the settings layout |
| [`Select`](/docs/components/gallery/select) (from `@base/ui/select`) | A styled dropdown over a native `<select>` |
| [`Switch`](/docs/components/gallery/switch), [`Segmented`](/docs/components/gallery/segmented), [`SearchButton`](/docs/components/gallery/search-button) | Toggles, segmented choices, the fold-out search |
| [`Table`](/docs/components/gallery/table), `THead`, `TBody`, `TH`, `TR`, `TD`, `IdCell`, [`EmptyRow`](/docs/components/gallery/empty-row) | Lists that open a record on row click |
| [`Pagination`](/docs/components/gallery/pagination), `pageCount`, `clampPage` (from `@base/ui/pagination`) | The pager strip under a table: rows per page, page X of N, first / previous / next / last |
| [`Modal`](/docs/components/gallery/modal), [`Menu`](/docs/components/gallery/menu), `MenuItem` | Dialogs and action menus |
| [`Combobox`](/docs/components/gallery/combobox), [`CommandList`](/docs/components/gallery/command-list), [`LookupDialog`](/docs/components/gallery/lookup-dialog) | Searchable pickers: in a field, in a popover, in a dialog |
| [`PanelSlide`](/docs/components/gallery/panel-slide) | The right-hand drawer that slides over the work area |
| [`Logo`](/docs/components/gallery/logo), [`Mark`](/docs/components/gallery/mark) | Branding |
| [`Avatar`](/docs/components/gallery/avatar) (from `@base/ui/avatar`) | A generated picture for a person's name |
| [`Brushatar`](/docs/components/gallery/brushatar) | A generated tile for an organization or workspace |

`Select`, `Avatar` and `Pagination` touch the DOM, so they have their own entry points and belong in client components
(`client:load`, or anywhere in the dashboard):

```tsx
import { Select } from '@base/ui/select'
import { Avatar } from '@base/ui/avatar'
import { Pagination, clampPage } from '@base/ui/pagination'
```

The Requests page shows the pattern: keep `page` (1-based) and `perPage` in the URL, slice the filtered rows, and send
any filter, search or page-size change back to page 1.

## Styling

Components use Tailwind classes backed by the tokens in `@base/styles/theme.css` (`bg-card`, `text-muted-foreground`,
`border-border`, `bg-primary`…). Each app's `global.css` imports that file and adds an `@source` line so Tailwind sees
the kit's classes.


## Billing

`@base/ui/billing` holds the subscription and billing components, ported to Solid from
[Billing SDK](https://billingsdk.com/docs/components) onto this kit's own buttons, badges, dialogs and tables. Client-only.

| Component | For |
| --- | --- |
| [`PricingTable`](/docs/components/gallery/pricing-table), [`UpdatePlanDialog`](/docs/components/gallery/update-plan-dialog), [`TrialExpiryCard`](/docs/components/gallery/trial-expiry-card) | Picking and changing a plan |
| [`SubscriptionManagement`](/docs/components/gallery/subscription-management), [`CancelSubscriptionDialog`](/docs/components/gallery/cancel-subscription-dialog), [`Banner`](/docs/components/gallery/banner), [`BillingSettings`](/docs/components/gallery/billing-settings) | The current subscription and its preferences |
| [`UsageMeter`](/docs/components/gallery/usage-meter), [`UpcomingCharges`](/docs/components/gallery/upcoming-charges), [`InvoiceHistory`](/docs/components/gallery/invoice-history) | Usage, the next bill, past invoices |
| [`PaymentDetails`](/docs/components/gallery/payment-details), [`PaymentSuccessDialog`](/docs/components/gallery/payment-success-dialog) | Taking a card and confirming a payment |

They share Billing SDK's `Plan` and `CurrentPlan` shapes. The dashboard uses them in Settings › Billing
(`dashboard/components/BillingPanel.tsx`) and in plan onboarding (`dashboard/routes/PlanOnboarding.tsx`), both reading
`dashboard/stores/billing.ts`. That store keeps everything in the browser and charges nothing: replace its actions with
calls to a payment provider to go live.

## AI chat kit

`@base/ui/ai` holds the chat components: message bubbles, the prompt input, tool calls, plans, citations, run status
and the rest. They are Solid ports of [Pasta UI](https://pastaui.com/docs/component) and are client-only. Import the
styles once in an app's `global.css` with `@import "@base/ui/ai/styles.css";`.

```tsx
import { MessageBubble, PromptInput, ToolResult } from '@base/ui/ai'
```

All of them are on the [live gallery](/docs/components/gallery#chat-title) too. Their sample data lives in
`src/dashboard/assistant/demos.tsx`, which both galleries and the Assistant page read. The Assistant
(`/app/assistant`) starts as an empty chat: name a component in a message ("show me ToolResult") and the reply shows
it in place, and each gallery cell's "Test in chat" does that for you.
