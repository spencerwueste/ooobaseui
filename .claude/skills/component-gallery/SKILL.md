---
name: component-gallery
description: Keep a page lean while showing off a whole component kit. The page renders only what it really uses; every component also lives on a gallery sub-page: an index of names with a live preview on hover, and a page per component (<gallery>/<component-name>) with its demo, code and a link back to where it appears for real (in a chat, "Test in chat" makes the reply show it; elsewhere, "See it in <page>"). Use this whenever someone adds a set of components (a UI kit, a port of a library, AI chat components, dashboard widgets) to an app or its docs and wants people to know they exist without cluttering the page — or says things like "move the unused components to a sub page", "add a components page", "make the docs have components", "let me test this component in the chat", "show it in the real page", "component gallery", "hover to preview components", "a page per component", "playground", or "storybook-style page inside the app", even if they don't use the word gallery.
---

# Component gallery: a lean page, a gallery for the rest, and a way back

The problem this solves: a page built from a big component kit tends to either show only a few pieces (and nobody
learns the rest exist) or cram everything in (and stops being usable). The pattern splits the two jobs:

- **The page** shows only what it genuinely uses, in its natural empty or default state.
- **The gallery** lists *every* component of the kit by name, grouped. Pointing at a name previews the component
  live; clicking opens the component's own page, `<gallery>/<component-name>`, with the live demo, its code and the
  next and previous components (§2).
- **The bridge** links the two both ways: the page links to the gallery, and each component's page links to where it
  appears for real, ideally making it appear there (§3).

The bridge is the point. A storybook shows a component alone; this shows it in its real surroundings (layout,
spacing, scroll, state), which is where most problems show up.

The two views are already built: `apps/app/src/gallery/index.tsx` exports `ComponentIndex` (the front page) and
`ComponentStage` (one component's page); `gallery/names.ts` has the name helpers (`slugOf`, `titleOf`, `bySlug`,
`matches`, `sourceFor`). A new gallery is a registry plus a thin route that feeds them. Don't write another grid.

Three worked examples in this repo, worth reading before you build a fourth:

- **App page with summoning** — `apps/app/src/dashboard/`: `assistant/demos.tsx` (registry),
  `routes/AssistantComponents.tsx` (`/app/assistant/components` and `/app/assistant/components/<name>`),
  `routes/Assistant.tsx` (the chat; a component's "Test in chat" opens it and the reply shows the component).
- **App pages that already use their components** — `dashboard/requests/demos.tsx` (registry; `kit.ts` says which
  shared-kit pieces each page uses), `routes/RequestComponents.tsx` (one gallery per sub route:
  `/app/requests/components` for the list and `/app/requests/<id>/components` for each request, whose demos show that
  request's own data), `requests/summon.ts` ("See it in …" opens the page with `?show=<Name>` and the page rings the
  element tagged `data-component`).
- **Docs, static pages** — `apps/app/src/docs/demos.tsx` (registry for the shared kit), `docs/Gallery.tsx` (which
  also reuses the chat gallery's items rather than copying them), `pages/docs/components/gallery.astro` and
  `gallery/[name].astro` (`/docs/components/gallery/<name>`), linked from the Components doc's table and the sidebar.

## 0. Decide where things go before writing code

- **Which page is "the page"?** An app screen (chat, editor, dashboard) or a doc *about* the components. For an app
  screen the gallery is `<page>/components`. When an area has sub routes (a list and a record), each sub route gets
  its own gallery (`/requests/components`, `/requests/<id>/components`) from **one** registry: every entry says which
  page uses it, the bridge prefers the page the gallery was opened from, and record galleries render the record
  they were opened from. For a docs page about components, don't nest `components/components`;
  use something like `<docs>/components/gallery` and keep the doc itself as the lean prose + reference table.
- **How can each component be shown for real?** Look at the target pages, not just the kit:
  - the target page can *summon* a component (a chat, an editor's insert menu) → a "Try it" that summons it (§3);
  - some page already uses it → a "See it in <page>" link to that page, opened as-is;
  - nothing uses it yet → say so on its page ("Not in the app yet") rather than inventing a link.
  Note when a target sits behind sign-in and the gallery's readers may not have an account (docs often), so the link
  may land on a sign-in page.
- **Does the host page run JavaScript?** App pages do. Static/markdown docs often don't, and live demos need it (§5).
- **Is there already a registry for some of these components elsewhere?** Import it. Two galleries reading one list
  beat two copies of sample data that drift.

## 1. One registry per kit

Put each kit's demos in one file near the page that owns them (`<area>/demos.tsx`). Every page that shows the kit
imports it.

```ts
export type Demo = {
  name: string            // the component's export name; what users type or filter by
  group: string           // section heading on the gallery
  about: string           // one plain sentence: what it is for, not how it's built
  from?: string           // the import line to show, e.g. "@base/ui/select"
  usedIn?: { label: string; href: string }   // where it appears for real, if summoning isn't possible
  wide?: boolean          // spans two gallery columns
  panel?: { title: string; meta: string }    // opens beside the page instead of inline (§4)
  render: (p: { fill?: boolean }) => JSX.Element
}
```

Make each `render` a **small component of its own**, holding its own state, so one demo works in a hover preview, on its own page, in
a chat reply or twice on one page, and interactive demos actually respond. Don't build demos from module-level JSX
values: in Solid (and anything that renders real DOM nodes) a JSX value is one node, and a second use steals it.

Demos must be **quiet on mount**: no taking focus, no scrolling the page, no opening overlays. A component that
focuses itself when shown (a command list, an autofocus field) goes behind a button in its demo, or the gallery
jumps on load.

Write sample data in the app's own domain (its requests, teams, numbers), not lorem ipsum, so the gallery doubles as
a picture of how each component is used here.

## 2. The gallery: an index of names, and a page per component

Two routes per gallery, one route component (`<gallery>/:name?`), both views from `apps/app/src/gallery`:

**The front page (`ComponentIndex`).** Names only, no cells:

- Columns by group (CSS columns, groups don't break across them); each group is a small heading with its count,
  then the names as large quiet links. Names are shown spaced ("Request Header") and addressed in kebab case
  (`request-header`); the export name stays the identity everywhere else.
- **Hover or keyboard focus previews the component**: one floating panel beside the name (to its right if there's
  room, else its left, clamped to the window), rendering the demo live and scaled down. It ignores the pointer, is
  portaled out of the scroll container, appears after a short delay, and is skipped on touch screens. This is why
  demos must be quiet on mount (§1). Don't animate it in with opacity: a half-faded preview over the next column
  is unreadable.
- **Click opens `<gallery>/<component-name>`.**
- Reachable from the page (a "Components" button in an app page bar; a sidebar entry and the reference table in
  docs), with a way back, a count of everything shown, and a name filter using the loose matching of §3.
- **Every** component appears, including those the page also uses. The gallery is the catalogue; the page is a use.

**A component's page (`ComponentStage`).**

- The title, the export name in mono with the `about` line, and the bridge link top right ("Test in chat", "See it
  in <page>", or "Not in the app yet").
- The live demo alone in the middle of the sheet, wider for `wide` demos, remounted when you step to another.
- A bar at the bottom: previous, **Preview**, **Code**, next. Previous and next follow registry order.
- **Code** shows the import line and the demo's own source. `sourceFor(raw, name)` cuts it out of the registry file
  imported with `?raw`: the demo function a line names (`render: ButtonDemo`) or the inline expression. So keep
  registry lines in the shape `  { name: 'X', …, render: XDemo },` and demo functions ending in a `}` at column 0.
- Look the component up loosely (`bySlug`), so `/tool-result`, `/ToolResult` and `/toolresult` all work; an unknown
  name gets an empty state with a link back, not a blank page.
- Link to this page from wherever the component is mentioned (a docs reference table, an error message). If older
  links pointed at an anchor on the front page (`#Button`), have the front page forward them.

Follow the host's page conventions (here: one sheet per app page, parts divided by hairlines, not separate cards).

## 3. The page, and summoning a component into it

**Start in the page's natural state.** A chat starts empty, with a greeting, one line saying components can be
summoned by name, a link to the gallery, and a few clickable suggestions that do exactly that. Don't pre-fill the
page with a scripted showcase; that's the gallery's job.

**Summon by URL.** The bridge link on a component's page goes to `<page>?show=<Name>`. On mount the page reads `show`, clears it with a `replace`
navigation (so reload or Back doesn't repeat it), checks it against the registry, then triggers the component *the
way the page normally would*. In a chat: send `promptFor(name)` as if typed, so the reply goes through its normal
states (sending, thinking, typing, streaming) and the component arrives under the reply's text. Elsewhere: open the
panel, insert the block, select the tool, whatever the real path is. On a page that already shows the component
(a record page and its header), "showing" it means pointing at it: tag the page's parts with
`data-component="Name OtherName"`, and on `show` scroll the tagged element into view and ring it for a couple of
seconds (`requests/summon.ts`); if it lives inside a dialog, open the dialog first. Look for the element for a few
seconds, since the page's data may still be loading.

**Summon by name** where the page takes text. Match loosely: lower-case and strip non-alphanumerics on both sides
("tool result" = "ToolResult" = "tool-result"); try longer names first and blank out each match so
`FollowUpSuggestions` isn't also read as `FollowUp`; keep the order they were named. Text naming nothing gets the
page's ordinary behaviour plus a hint. Where there's no text box (docs), the same matching drives the gallery filter.

## 4. Placement: not everything belongs inline

Mark components that have another home in the registry and let the page put them there:

- **Long documents** (a report, a long diff, a file preview) open in a **side panel** on the right; the inline reply
  carries a small reference card that reopens it. No title bar on the panel (the document has a title); a **panel
  icon button in the page bar, right of the gallery button**, toggles it, disabled until there's something to show.
  The document fills the panel edge to edge: pass `fill` so the component drops its card chrome and height cap, and
  let only the component scroll, not the panel around it, or sticky things (progress bars) appear to drift.
- **Input modes** (voice input, a second composer) stay on the gallery rather than becoming a mode switch on the
  page, unless the page truly needs them. They're still summonable by name.
- Things that sit *beside* the main flow (cost, context window, connection, memory, background runs) are gallery
  material; summoning one shows it in the reply.

## 5. Host-page pitfalls

- **Static / markdown pages.** Live demos can't sit in a `.md` file without MDX. Make the gallery its own page (e.g.
  an `.astro` page in the docs layout) that mounts one browser-only island (`client:only="solid-js"` when the kit has
  browser-only components such as dropdowns or animated avatars). Keep the other docs pages JavaScript-free and check
  in the build that only the gallery ships JS. Add the page to the docs navigation; nothing finds it otherwise.
- **Host styles leak into demos.** Content wrappers like `.prose` usually sit outside Tailwind's layers and beat the
  kit's utility classes (table padding, paragraph margins, link colours). Render the gallery outside them.
- **Routes listed for a static build.** If the app's routes are prerendered from a list (here
  `apps/app/src/pages/app/[...path].astro` `getStaticPaths`), add the gallery **and one path per component** there,
  or they 404 and the client router papers over it. Don't import a registry to get the names: that runs its
  browser-only imports (stores that fetch, client-only components) in the build. Import the registry file with
  `?raw` and read the names out of it, and keep anything else the list needs in a plain data file (`requests/kit.ts`).
  Astro lifts `getStaticPaths` out of the page, so helpers it calls must be imports or defined inside it; a `const`
  beside it in the frontmatter is "not defined" at run time.
- **Solid's built-in names.** Don't name a local component `Index`, `For`, `Show`, `Switch`, `Match`, `Portal` or
  `Dynamic`: the compiler swaps in the built-in and the page renders nothing, with no error.
- **Scroll containers** holding absolutely positioned bits (screen-reader-only text, indicators) need `position:
  relative`, or those bits escape and make the outer layout scroll.
- **Focus rings on inline fields** inside a box that is itself the control (a prompt textarea, a search inside a
  menu): drop the global `:focus-visible` outline and let the box show focus (`focus-within`). A utility like
  `outline-none` may lose to a global rule, so look in the browser.
- **One entry point** for each kit's components and one stylesheet, imported once by the app.

## 6. Check it in the running app

Typechecking says little here; open the pages.

1. The page loads in its natural state and links to the gallery; the gallery links back.
2. The front page lists every component (count = registry length); the filter finds names typed loosely.
3. Hovering a name shows its preview beside it, inside the window, fully opaque; moving away removes it.
4. Clicking a name opens `<gallery>/<component-name>`; Preview and Code both show something; next and previous
   step through in order; a made-up name shows the empty state. Load one component page directly (not via a click)
   to prove the route is prerendered.
5. Every bridge link works: a summon round trip lands on the page, the `show` parameter is gone from the address,
   and the component appears in context (in a chat, after the reply text; on a page that already has it, ringed);
   "See it in" links open the right page.
6. Links from the reference land on the component's page.
7. Nothing grabs focus or scrolls on load; panel-placed components open beside the page and toggle.
8. No new console errors and no sideways scroll; scroll the long demos to the bottom.

If the browser pane is hidden, animations and transitions don't advance, so screenshots show half-faded or
half-width states; measure with script (`getBoundingClientRect`, computed width with transitions disabled) rather
than trusting the picture, and say what you couldn't see.
