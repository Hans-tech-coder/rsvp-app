# Conventions

Match the code around you. These are the patterns the codebase already uses.

## Next.js 16 specifics

- Read `node_modules/next/dist/docs/` for any Next API before using it; this
  version differs from older Next.js.
- Request-time redirect logic lives in `src/proxy.ts` (default export `proxy`,
  plus `config.matcher`). Do not create `middleware.ts`.
- `cookies()` is async: `const store = await cookies()`.
- Server actions: file starts with `'use server'`, lives in `src/app/actions/`.
- Admin data pages use `export const dynamic = 'force-dynamic'` and call
  `const { eventId } = await requireCurrentEventPage(min?)` first (the event
  picked in the switcher); client admin pages read it with
  `useCurrentEventId()`. No admin page names `DEFAULT_EVENT_ID`. Every admin server action
  calls `await requireEventRole(eventId, min?)` as the first line inside its
  `try`, and records a mutation with `logActivity(eventId, actor, action,
  target)` (see `docs/security.md`). Who may do what is decided in
  `src/lib/permissions.ts` only; the admin UI reads the same functions through
  `useEventAccess()` to hide what a role cannot change.
- Remote images must be on a host listed in `next.config.ts`
  (`images.unsplash.com`, `firebasestorage.googleapis.com`).

## Files and naming

- Imports use the `@/` alias (`@/components/...`, `@/lib/...`).
- Guest screens: `src/components/screens/<Name>Screen.tsx`, **named export**
  `export function <Name>Screen({ onContinue }: <Name>ScreenProps)`.
- Admin editors: `src/app/admin/content/<Name>Editor.tsx`, named export.
- Admin data pages: default export in `page.tsx`, client part in
  `<Name>Client.tsx` (default or named export — follow the folder).
- Shared types in `src/types/index.ts`.

## Server actions

- Wrap the body in `try/catch`; return `{ success: true, ...data }` or
  `{ success: false, error: string }`. Never throw to the client.
- Use `getAdminDb()` from `@/lib/firebase/admin` — call it inside the function,
  not at module top level.
- **Firestore paths come from `paths` in `@/lib/eventPaths`**, never a literal
  collection name: `getAdminDb().doc(paths.guest(eventId, code))`,
  `.collection(paths.registryGifts(eventId))`, and in the browser
  `doc(db, paths.content(eventId, 'faq'))`. A new collection gets a builder
  there (and a rule in `firestore.rules`).
- An action on event data takes `eventId: string` as its **first** argument.
  Guest components pass `useWeddingContent().eventId`; admin client components
  and editors pass their `eventId` prop.
- Any read-then-write on counts or status uses `runTransaction`; multi-doc
  writes without reads use `batch()`.
- Timestamps: `FieldValue.serverTimestamp()` on write; convert with
  `.toDate().toISOString()` before passing to a client component.
- A guest-facing action that can fail in a way the guest should read also
  returns a `code` (e.g. `'invalid' | 'used' | 'failed'`); the screen maps the
  code to a site-text message. The `error` string is for logs only.

## Guest-site styling

- Tailwind v4 theme tokens from `globals.css` `@theme`:
  - colors, semantic names (renamed from `wedding-*` in Oct 2026, F6):
    `ink` (text), `surface` (background), `surface-soft` (panels),
    `primary`, `primary-light`, `primary-deep`, `accent`, `accent-light`,
    `accent-dark` (use as `bg-surface`, `text-accent`, `border-accent/30`, …).
    Each event can change all nine in the Colors & Fonts tab; the
    `globals.css` values are only the Wedding default (see "Theme" in
    `docs/content-system.md`)
  - font roles (renamed from `font-cinzel`/`-cormorant`/`-inter` in Oct 2026,
    F7): `font-heading` (titles, names, uppercase), `font-elegant` (subtitles,
    italic prose), `font-body` (UI text, the default). Each event picks a
    pairing that fills the three roles (Colors & Fonts tab; default Classic =
    Cinzel / Cormorant Garamond / Inter). Never name a family in a component
    (`font-[Cinzel]`, `style={{fontFamily}}`): it would not follow the pairing.
    `font-serif`/`font-sans` are Tailwind's system stacks, not the event's fonts
- Dark background, light `ink` text is the base look. Do not introduce new hex
  or `rgba(...)` colors in components: they would not follow the event's theme.
  A tinted glow or shadow mixes a token, e.g.
  `shadow-[0_0_8px_color-mix(in_srgb,var(--color-primary)_80%,transparent)]`
  (or `color-mix(in srgb, var(--color-accent) 50%, transparent)` in a style or
  CSS). Neutral black/white shadows are fine. A canvas or WebGL effect reads
  the token from `getComputedStyle(document.documentElement)` (see
  `InkRevealCanvas`, `DepthParallaxScene`, `WeddingCursor`). A new color token
  goes into `@theme`, `src/lib/theme.ts` (`THEME_COLOR_KEYS`, info, every
  preset) and is then editable.
- Mobile-first; the site is used mostly on phones. Use `100dvh`, not `100vh`.
- Hide scrollbars with `.no-scrollbar` where the design needs it.
- **No hard-coded guest-visible words in components.** A screen's content comes
  from `useWeddingContent()`; every button, label, hint, error and menu name
  comes from `useSiteText()` (`siteText` in `wedding-content.json`, edited in
  the Site Text tab). Values inside a sentence use `{name}` placeholders
  filled with `fillText()` / `fillNodes()`, never string concatenation, so the
  admin can reorder words. `aria-*` labels and image `alt` text are the
  current exception. Checklist: `docs/content-system.md`.

### Landing page tokens

The landing page (`/`) is the exception to the dark look, the editable words and
`ScrollMotion`. Its colors, type sizes, spacing, radii and button colors are
tokens in one block in `globals.css`, `:root:has(.landing)`, with `.landing-dark`
for dark areas. They are scoped because the guest site and admin use the same
names (`--color-surface`, `--color-accent`) with other values. Classes are
`lp-*` in `src/components/landing/landing.css`: use the tokens, no new hex; two
button styles (`lp-btn-primary`, `lp-btn-secondary`) and one label style
(`lp-label`). The page scrolls natively and reveals with `reveals.ts`.

## Motion

- Screen-level motion: Motion 12 (`motion.div`, `AnimatePresence`), imported
  from `motion/react`. The old `framer-motion` package is gone; never add it back.
- Text, number, and skeleton reveals: CSS classes in `globals.css`
  (`.t-stagger`, `.t-digit`, `.t-skel`) driven by `TextsReveal`,
  `PopInNumber`, and friends. Text reveals move with `transform` and
  `opacity` only; `filter: blur` is kept for the image blur-up and ends at
  `filter: none`, and for the slider cards' hover dim (`.t-view-*`, see
  `ViewOverlay.tsx`), which sits on the image wrapper. Hover-only effects are
  gated on the `t-mouse` class on `<html>`, never on `@media (hover: hover)`:
  some Chrome installs report `hover: none` with a real mouse. An inline
  script in `layout.tsx` sets `t-mouse` from the `(hover: hover) and
  (pointer: fine)` query or the first mouse move, and a touch clears it, so
  hovers never stick on touch. Tailwind's `hover:` (and `group-hover:`) is
  redefined in `globals.css` to use it; in hand-written CSS write
  `:where(.t-mouse) .x:hover`. Do not add a permanent `will-change`.
- Focus pattern: anything clickable is keyboard-reachable. A non-button
  element that opens something (e.g. a photo card) gets role="button",
  `tabIndex={0}`, an `aria-label`, Enter on keydown and Space on keyup
  (`viewCardProps` in `ViewOverlay.tsx` does this). Its hover reveal is
  repeated for `:focus-visible` *outside* the hover media query, with a
  visible gold ring (`--color-accent`); draw the ring inside the
  element when a scroll container would clip it. React to keyboard focus
  only when the target `matches(':focus-visible')`, so mouse and touch
  focus change nothing. A modal moves focus in on open, traps Tab, and
  returns focus to its opener on close (see `circular-image-gallery.tsx`).
  Decorative duplicates (loop copies) are `aria-hidden` with `tabIndex={-1}`.
  The same role also makes the wedding-ring cursor tilt over it; a clickable
  element with no role gets `data-cursor="hover"` instead (`WeddingCursor.tsx`).
- Timing values come from the CSS variables at the top of `globals.css`
  (`--duration-*`, `--ease-*`, `--distance-*`, `--scale-*`, `--blur-*`).
  The main ease is `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease-smooth-out`).
- Scroll motion: use the primitives in `src/components/ui/ScrollMotion.tsx`,
  not ad-hoc `whileInView`/`useScroll`. The page never scrolls, so a scrolling
  screen puts a ref on its own scroll element and wraps its content in
  `<ScrollContainerProvider containerRef={ref}>`; the primitives read it for
  `viewport.root` and `useScroll({ container })`.
  - `<ScrollReveal delay?>` fades and rises once (16 px, 800 ms,
    `--ease-smooth-out`). `<ScrollReveal stagger>` instead staggers its direct
    `<ScrollRevealItem>` children (120 ms apart, or pass seconds).
  - Columns that sit side by side on desktop but stack on phones: give each
    its own `<ScrollReveal>` and delay the second by
    `SCROLL_MOTION.revealStagger`, instead of one `stagger` parent — a stagger
    parent would reveal the stacked column while it is still off-screen.
  - Long lists (e.g. FAQ questions): same reason — one `<ScrollReveal>` per
    item, with a light stagger from a capped index delay
    (`Math.min(index * 0.06, 0.24)` in `FaqScreen`), so the items visible
    together are offset and later ones never lag.
  - `<Parallax distance?>` drifts its layer on `y` by ±24 px (max 40) while it
    crosses the view. Give it classes that make it taller than an
    `overflow-hidden` parent by `distance` each side (e.g.
    `absolute inset-x-0 -inset-y-6`). Images and decorative layers only.
  - Tokens: `--duration-scroll-reveal`, `--distance-scroll-reveal`,
    `--stagger-scroll-reveal`, `--distance-parallax` in `globals.css`,
    mirrored by `SCROLL_MOTION`; change both together.
  - Rules: no bounce; reveals play once; text only reveals, never parallax;
    at most one parallax element per viewport; no scroll effects on form
    inputs; never stack a primitive on an element that already has
    `whileInView` (replace it). Under reduced motion every primitive renders a
    plain static `div`.
  - `ScrollReveal` triggers at `viewport.amount: 0.2`, so a block taller than
    5× its scroll container never reveals. Wrap per card/column/item, as the
    screens do, rather than around one long block.
- Reduced motion: any new motion must respect `prefers-reduced-motion`
  (`useReducedMotion` in Motion code, a `@media (prefers-reduced-motion:
  reduce)` rule in CSS). Known older exceptions are listed in
  `docs/current-state.md`.
- Canvas effects (`TwinkleSparks`, `InkRevealCanvas`) cancel their animation
  frame on unmount and cap the device pixel ratio at 2 — keep both in any new
  canvas effect. `TwinkleSparks` also pauses while off-screen or the tab is
  hidden, and draws its glow from pre-rendered sprites instead of setting
  `shadowBlur` every frame. `DepthParallaxScene` (WebGL) caps the ratio at 1.5
  instead, since every pixel samples the photo twice, and pauses the same way.
- Before writing Motion code, use the `motion` skill
  (`.claude/skills/motion/`). It searches the live Motion docs through the
  free `motion` MCP server in `.mcp.json`, so API details come from the docs
  rather than memory. The Motion+ features (MotionScore audits, example
  source, transition editor) are not set up.

## Admin styling

- Neutral palette: `bg-white dark:bg-zinc-900`, borders `gray-200 /
  zinc-800`, primary buttons `bg-gray-900 text-white dark:bg-zinc-100
  dark:text-zinc-900`. Light/dark via `@teispace/next-themes` (`ThemeToggle`).
- Icons: `lucide-react`.
- Confirmations and alerts: `AdminModal` (never `window.confirm`; some old code
  still uses `alert()` for errors).
- Tables: client-side search/filter + `TablePagination`.
- Sortable lists: `@dnd-kit/core` + `@dnd-kit/sortable`, ids from `nanoid`.
  `ScreenList` (`src/app/admin/components/`) is the controlled pattern for a
  list of guest screens: drag handle plus up/down arrows (touch and keyboard),
  a `role="switch"` show/hide toggle, a name field with the default as
  placeholder; the caller owns the data and the save.
- Content editors lay out by their pane with Tailwind container queries
  (`@container` on the pane, `@lg:` / `@2xl:` / `@3xl:` in the editor), so
  one editor fits the content page and the visual builder drawer.
- An admin preview drawn with the guest site's classes (`bg-surface`,
  `text-accent`, `font-heading`…) takes the colors and fonts as an inline
  style from `themeVars(colors, pairing)` in `src/lib/theme.ts` (Colors &
  Fonts tab, New Event wizard).
- Admin page ↔ draft preview iframe talk only by same-origin `postMessage`
  with the typed messages of `src/lib/builderMessages.ts` (read with
  `readBuilderMessage` / `readPreviewMessage`, which drop other origins).

## Verification

The only automated tests are unit tests for the `/api/download` URL allowlist
(`src/lib/downloadProxy.test.ts`, Vitest; `npm test` runs `src/` only, so the
skill test files under `.claude/` and `.agents/` are not picked up). Before
calling work done:

1. `npm run lint`
2. `npm run build` (type errors show here)
3. `npm test` if you touched `/api/download` or `src/lib/downloadProxy.ts`
4. Run `npm run dev` and check the change in the browser at phone width
   (guest site) or in `/admin` (admin). The `verify-and-stop` skill covers
   this.

### Motion performance check

Run this after any change to motion, a screen swap, loading, images, or
scrolling on the guest site, to catch jank coming back.

Measure on a **production build**. The dev server adds overhead and runs
StrictMode double renders, which hide real numbers. Run `npm run build`, then
`npm run start` (launch config `prod`). Open `http://localhost:3000` in the
browser pane at 375×812 and paste this with the JavaScript tool (it uses
`buffered: true`, so a reload right after still counts):

```js
window.__perf = { cls: 0, shifts: [], longtasks: [], slowFrames: 0, frames: 0 };
new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) {
  __perf.cls += e.value;
  __perf.shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime),
    nodes: (e.sources || []).map(s => s.node ? (s.node.id || String(s.node.className).slice(0, 60) || s.node.nodeName) : '?') });
} }).observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver(l => { for (const e of l.getEntries())
  __perf.longtasks.push({ d: Math.round(e.duration), t: Math.round(e.startTime) });
}).observe({ type: 'longtask', buffered: true });
// Count frames > 25 ms for `ms` milliseconds; start it, then trigger a transition.
window.__fps = (ms = 3000) => new Promise(res => { let last = performance.now(), end = last + ms;
  __perf.slowFrames = 0; __perf.frames = 0;
  (function tick(now) { __perf.frames++; if (now - last > 25) __perf.slowFrames++; last = now;
    now < end ? requestAnimationFrame(tick) : res({ frames: __perf.frames, slow: __perf.slowFrames }); })(last); });
```

| Scenario | Pass when |
| --- | --- |
| S1 cold load → loading screen → Welcome | CLS < 0.05, first Welcome text ≤ ~700 ms |
| S2 Welcome → Our Story (tap Continue) | first new text ≤ ~300 ms after the tap |
| S3 scroll Our Story top → bottom | slow frames ≤ 5 % |
| S4 menu → Gallery, open/close the circular gallery | no long task > 50 ms |
| S5 Details → Dress Code → Gallery with the back button | same as S2 |

All scenarios also need CLS < 0.05, no long task > 50 ms, and slow frames
≤ 5 %.

- The step is saved in `localStorage`. Reset `event:hans-and-czay:currentStep`
  before S1, and raise `event:hans-and-czay:highestVisitedStep` so the menu can
  reach Gallery for S4.
- Reload with `location.reload()`, not `navigate`. The pane hides the tab
  during `navigate`, which pauses rAF and skips FCP.
- The pane cannot throttle the CPU or emulate `prefers-reduced-motion`. Check
  reduced motion in the code, and check the feel on a real phone.
- **Baseline (2026-09-24, after the jank fixes and scroll effects):** CLS 0 in
  every scenario, no long tasks, at most 1.6 % slow frames, and new text
  161–220 ms after a tap. Smooth on a real Samsung Galaxy A56. The full tables
  are in git: `git show 308e0a6:docs/plans/motion-polish/findings.md`.

## Commits

Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:` …), imperative,
short subject. The `caveman-commit` skill writes these.

Saying **"push the changes"** (or `/push-changes`) triggers the `push-changes`
skill in both Antigravity and Claude Code: a review subagent checks the diff
and `docs/` sync, `npm run check:push` (`scripts/guardrail-push.mjs`) runs the
blocked-file/secret scan plus changed-lines ESLint, `test`, and `build`, `caveman-commit`
formats the commit message, and `git push` pushes to GitHub. `.githooks/pre-push`
(installed via `core.hooksPath` in `npm run prepare`) enforces the same
`guardrail-push.mjs` check on manual `git push` runs.

## Plans

- Implementation plans for features and fixes live in `docs/plans/<name>/`
  (a `README.md`, plus task files if the plan is split). The folder is in
  `.gitignore`, so plans stay on this machine and never reach a commit or push.
- Never commit a plan, and never force-add one (`git add -f`). Do not link a
  plan from a tracked doc as if it will exist later.
- Before closing a plan, move anything durable into the matching `docs/` file
  (see "Keeping this guide updated" in `PROJECT_GUIDE.md`): results, baselines,
  quirks, parking-lot items. Then delete the plan folder.
- Plans are local, so a fresh git worktree or another machine will not have
  them. Run a plan from this checkout.
- Older plans committed before this rule are only in git history (e.g. the
  motion-polish baseline cited under Verification).
