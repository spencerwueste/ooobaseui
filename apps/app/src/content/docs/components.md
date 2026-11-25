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

| Component | Use it for |
| --- | --- |
| `Button`, `ButtonLink` | Actions; `variant` is `primary`, `outline`, `ghost` or `danger` |
| `Card`, `Section`, `Stat`, `Eyebrow`, `Empty` | Surfaces, titled blocks, figure tiles, empty states |
| `Badge`, `Count` | Status chips (with a `tone` and optional icon), list counts |
| `Input`, `Textarea`, `Field`, `Row` | Forms; `Row` is the settings layout |
| `Select` (from `@base/ui/select`) | A styled dropdown over a native `<select>` |
| `Switch`, `Segmented`, `SearchButton` | Toggles, segmented choices, the fold-out search |
| `Table`, `THead`, `TBody`, `TH`, `TR`, `TD`, `IdCell`, `EmptyRow` | Lists that open a record on row click |
| `Pagination`, `pageCount`, `clampPage` (from `@base/ui/pagination`) | The pager strip under a table: rows per page, page X of N, first / previous / next / last |
| `Modal`, `Menu`, `MenuItem` | Dialogs and action menus |
| `Logo`, `Mark` | Branding |
| `Avatar` (from `@base/ui/avatar`) | A generated picture for a person's name |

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
