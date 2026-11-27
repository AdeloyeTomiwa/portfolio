# Style guide

Visual system for Oluwatomiwa Adeloye's portfolio. It copies the **look and feel** of
[mrbayo.dev](https://mrbayo.dev) (layout, spacing, type scale, buttons, cards, motion) and uses
my own name, content, logo and photo. Per the PRD, the accent is **deep teal**, not mrbayo.dev's
maroon, so the site does not read as a copy. Every other value matches the reference.

**Source.** The values come from mrbayo.dev's compiled stylesheet
(`/_next/static/chunks/10qf9297t2_rd.css`, fetched 26 Nov 2026) and a 1440 px desktop
screenshot. The stylesheet repeats some selectors, so later rules override earlier ones; the
tables give the value that finally applies. `docs/ref-desktop.png` and `docs/ref-mobile.png` did
not exist, so mobile values come from the stylesheet's `@media` rules, not a screenshot.

**Code.** The tokens live in `frontend/src/styles/tokens.css` (CSS variables, light and dark),
are mapped to Tailwind in `frontend/src/index.css` (`@theme inline`), and are used by the
components in `frontend/src/components/ui`. You can see them all at **`/styleguide`**.

Legend: **Exact** = read from the CSS · **Adapted** = deliberately changed · **Chosen** = not
on the reference, so I picked a value.

---

## 1. Colour

The reference is near-monochrome: Apple-style greys ("ink"), white and off-white surfaces, one
accent. Sections alternate between white and `soft` grey.

| Token | Reference (light) | **Ours (light)** | **Ours (dark)** | Use | Status |
|---|---|---|---|---|---|
| `--canvas` | `#ffffff` (`--white`) | `#ffffff` | `#0b0b0c` | Page background, white sections | Exact / Chosen (dark) |
| `--soft` | `#f5f5f7` | `#f5f5f7` | `#141416` | Grey sections (`section.grey`) | Exact |
| `--surface` | `#ffffff` | `#ffffff` | `#1a1a1d` | Cards, stats panel, rows | Exact |
| `--fill` | `#eff1f4` | `#eff1f4` | `#242428` | Secondary button, inputs, nav hover | Exact |
| `--fill-hover` | `#e6e9ee` | `#e6e9ee` | `#2e2e33` | Secondary button hover | Exact |
| `--ink` | `#1d1d1f` | `#1d1d1f` | `#f5f5f7` | Headings, body text | Exact |
| `--ink-2` | `#48484a` | `#48484a` | `#d1d1d6` | Nav links, labels, tags, about text | Exact |
| `--ink-3` | `#6e6e73` | `#6e6e73` | `#a1a1a6` | Muted text: leads, card text, stat labels | Exact |
| `--ink-4` | `#a1a1a6` | `#a1a1a6` | `#6e6e73` | Placeholders, disabled text only | Exact |
| `--hair` | `#00000014` (8 % black) | `#00000014` | `#ffffff1a` | 1 px dividers, header and marquee lines | Exact |
| `--accent` | `#690202` maroon (`--brand`) | **`#0f766e`** | `#0f766e` | Primary button, nav CTA, focus ring | **Adapted** |
| `--accent-hover` | `#7d0a0a` | **`#115e59`** | `#115e59` | Primary button hover | **Adapted** |
| `--accent-ink` | `#7a1414` (`--brand-ink`) | **`#0f766e`** | `#2dd4bf` | Eyebrows, text links, "Open ›" | **Adapted** |
| `--accent-soft` | `#69020214` (8 %) | **`#0f766e14`** | `#2dd4bf1f` | Accent badge background | **Adapted** |
| `--focus-ring` | `#69020229` (16 %) | **`#0f766e29`** | `#2dd4bf40` | 3 px ring on focused inputs | **Adapted** |
| `--danger` | `#e5484d` / ink `#d02b30` | same | `#ff6369` / `#ff8589` | Input errors | Exact |
| `--success` | `#1daa61` / ink `#15803d` | same | `#3dd68c` / `#4ade80` | Success messages | Exact |
| `--header-bg` | `#ffffffd1` (82 % white) | same | `#0b0b0cd1` | Sticky header behind blur | Exact |

**Why the hover goes darker.** On the maroon reference, hover is slightly *lighter*. White text
on a lighter teal (`#0d9488`) only reaches 3.7:1, which fails WCAG AA, so our hover goes darker
(`#115e59`, 7.6:1).

**Contrast checks.** These are WCAG contrast ratios (AA needs 4.5:1 for normal text), computed
from the hex values above:

| Pair | Light | Dark |
|---|---|---|
| `ink` on `canvas` | 16.8:1 | 18.1:1 |
| `ink-3` on `canvas` | 5.1:1 | 7.7:1 |
| `ink-3` on `soft` | 4.7:1 | 7.2:1 |
| `ink-2` on `fill` | 8.1:1 | 10.2:1 |
| White on `accent` | 5.5:1 | 5.5:1 |
| White on `accent-hover` | 7.6:1 | 7.6:1 |
| `accent-ink` on `canvas` | 5.5:1 | 10.6:1 |
| `accent-ink` on `soft` / `surface` | 5.0:1 | 9.3:1 |

`ink-4` (2.6:1) is only for placeholders and disabled states, never body text.

**Tech-logo colours.** The marquee and project tags show Simple Icons logos in **full brand
colour** (as on the reference; the PRD's "monochrome until hover" was not what the reference
does). A logo too dark to see on the dark theme (e.g. SQLite `#003B57`, GitHub) is drawn in
`ink` instead.

## 2. Typography

| | Reference | **Ours** | Status |
|---|---|---|---|
| Body font | System stack: `-apple-system, "SF Pro Text", "Segoe UI", Roboto, …` | **Inter Variable** (self-hosted, `@fontsource-variable/inter`), then the same system stack | Adapted: SF Pro cannot be self-hosted; Inter is the closest open match and the PRD's pick |
| Heading font | Same as body (`--font-heading: var(--font)`) | Inter Variable | Exact (same family) |
| Mono font | `ui-monospace, SFMono-Regular, Menlo, monospace` | **JetBrains Mono Variable**, then the same stack | Adapted (PRD) |
| Weights used | 400, 500, 600 | 400, 500, 600 | Exact |
| Smoothing | `-webkit-font-smoothing: antialiased` | same | Exact |

**Type scale.** Sizes in px; "≤1000" and "≤600" are the reference's two breakpoints.

| Role | Desktop | ≤1000 | ≤600 | Weight | Line height | Letter spacing | Colour |
|---|---|---|---|---|---|---|---|
| Hero h1 | 54 | 34 | 34 (31 ≤380) | 600 | 1.08 | −0.02em | ink |
| Section h2 | 28 | 28 | 24 | 600 | 1.15 | −0.02em | ink |
| Hero lead | 18 | 16 | 16 | 400 | 1.5 | 0 | ink-3, max 42ch |
| Section intro | 16 | 16 | 16 | 400 | 1.5 | 0 | ink-3 |
| About text | 16 | 16 | 16 | 400 | 1.6 | 0 | ink-2 |
| Body | 15 | 15 | 15 | 400 | 1.5 | 0 | ink |
| Stat value | 28 | 28 | 24 | 600 | 1.1 | −0.02em | ink, tabular numbers |
| Card title | 15 | 15 | 14.5 | 600 | 1.3 | 0 | ink |
| Eyebrow / text link / nav | 14 | 14 | 14 | 500 | 1.5 | 0 | accent-ink (nav: ink-2) |
| Card text | 13.5 | 13.5 | 13 | 400 | 1.5 | 0 | ink-3, clamp 3 lines (2 ≤600) |
| Label / stat label | 13 | 13 | 11.5 (stat) | 400 | 1.5 | 0 | ink-2 / ink-3 |
| Tag / card meta | 12.5 | 12.5 | 12 | 500 / 400 | 1.5 | 0 | ink-2 / ink-3 |
| Footer small | 12.5 | | | 400 | | | ink-3 |

- h1–h3 use weight 600, line height 1.15 and −0.01em letter spacing by default.
- Hero h1 uses `text-wrap: balance`.
- Form fields use 16 px text at ≤600 px, so iOS doesn't zoom in when a field is tapped.

## 3. Layout and spacing

| | Value | Status |
|---|---|---|
| Content width | `width: min(1100px, 100% - 40px)`; at ≤600: `100% - 32px` | Exact |
| Hero width | `min(1040px, 100% - 96px)`; at ≤1000: `100% - 32px` | Exact |
| Section padding (vertical) | 72 px; at ≤1000: 64 px | Exact |
| Section header | max-width 640 px, margin-bottom 22 px (≤600: 14 px), usually centred | Exact |
| Section intro | margin-top 10 px under the h2 | Exact |
| "All projects ›" link | margin-top 24 px (≤1000: 22 px), centred | Exact |
| Hero | 2 columns `1fr 320px`, gap 56 px, padding 84 px top / 56 px bottom; ≤1000: 1 column, centred, photo first, padding 36/32 | Exact |
| Hero photo | Circle, `soft` background, 320 px (≤1000: 150 px), `object-fit: cover; object-position: top` | Exact |
| Hero buttons | Desktop: 2-column grid, gap 12 px, max 440 px, buttons fill their cell; ≤1000: centred row, gap 10 px | Exact |
| Card grid | 3 columns (≤1000: 2, ≤600: 1), gap 20 px (≤600: 14 px); a short last row is centred | Exact |
| Stats panel | 3 columns, max 760 px centred, cells padded 18×20 px with 1 px hairline dividers inset 14 px | Exact |
| Footer | Padding 40/28 px, grid `1.4fr 1fr 1fr`, gap 32 px (≤600: 2 columns, gap 24 px) | Exact |
| Spacing grid | Multiples of 2 and 4 px (4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32 …), close to the PRD's 8 px grid | Exact |
| Breakpoints | Reference uses max-width 600 / 1000 / 1200. Tailwind is min-width, so ours are `sm` = 601 px, `lg` = 1001 px, `xl` = 1201 px | Adapted (same edges) |
| Anchor offset | `scroll-margin-top: 56px + 12px` on each section | Exact |
| Smooth scroll | `html { scroll-behavior: smooth }` (off with reduced motion) | Exact |

## 4. Radius and shadow

| Token | Value | Used on | Status |
|---|---|---|---|
| `--radius-card` | 14 px | Cards, stats panel, rows | Exact (`--radius`) |
| `--radius-field` | 10 px (textarea 12 px) | Inputs, selects | Exact (`--radius-sm`) |
| `--radius-button` | 999 px (pill) | Hero and section buttons | Exact |
| `--radius-nav` | 8 px (nav links), 9 px (nav CTA) | Header | Exact |
| `--shadow-card` | `0 0 0 1px #0000000f, 0 1px 2px #0000000a` | Card, stats, rows at rest | Exact |
| `--shadow-card-hover` | `0 0 0 1px #0000000f, 0 10px 28px #00000014` | Linked card on hover | Exact |
| `--shadow-float` | `0 14px 40px #00000029, 0 2px 8px #0000000f` | Menus, popovers | Exact |
| Dark shadows | Ring `#ffffff14`, drop shadows at 40–50 % black | | Chosen |

## 5. Buttons

All buttons are `inline-flex`, centred, `gap 6px`, weight 500, line height 1, no border,
`white-space: nowrap`, `transition: background .15s, opacity .15s`. Icons are 15 px.

| Variant | Background | Text | Hover | Reference class |
|---|---|---|---|---|
| **Primary** | `accent` | white | `accent-hover` | `.btn-dark` (brand override) |
| **Secondary** | `fill` | ink | `fill-hover` | `.btn-grey` |
| **Ghost (text link)** | none | `accent-ink` | underline | `.text-link`: no padding, 14 px, ends with "›" (U+203A, 16 px) |
| Disabled | `fill` | `ink-4` | none | `cursor: default` |

| Size | Height | Padding | Font | Radius | Used for |
|---|---|---|---|---|---|
| `lg` | 44 px (≤1000: 42 px) | 0 22 px (≤1000: 0 20) | 15 px (≤1000: 14.5) | pill | Hero, contact submit |
| `md` | 40 px | 0 18 px | 14 px | pill | General |
| `sm` | 32 px | 0 14 px | 13.5 px | 9 px | Header "Hire me" CTA |

Focus: `outline: 2px solid accent; outline-offset: 2px` on `:focus-visible`.

## 6. Cards

| Part | Style |
|---|---|
| Card | `surface` background, radius 14, `shadow-card`, flex column, `overflow: hidden`, `transition: transform .18s, box-shadow .18s` |
| Linked card hover | `translateY(-2px)` and `shadow-card-hover` |
| Media | Aspect ratio 16/9 (≤600: 16/8), image `object-fit: cover`; placeholder gradient `160deg, #b7c2d6 → #8e9bb4` |
| Body | Padding 14/16/16 px (≤600: 12/14/14), gap 6 px (≤600: 4) |
| Title | 15 px / 600 / 1.3 |
| Text | 13.5 px ink-3, clamped to 3 lines |
| Tags | Wrapping row, gap 6×12 px; each tag 12.5 px / 500 ink-2 with a 14 px logo, gap 5 px |
| Footer | `margin-top: auto`, padding-top 12 px, space-between: meta on the left, "Open ›" on the right |

## 7. Form fields

| | Style |
|---|---|
| Field | Column, label 13 px ink-2 with margin-bottom 6, field margin-bottom 16 |
| Input / select | `fill` background, no border, radius 10, min-height 40, padding 9×13 px, 15 px (16 px ≤600), line height 1.4, caret in accent |
| Focus | Background turns `surface`, ring `0 0 0 3px focus-ring`, no outline |
| Invalid | `box-shadow: 0 0 0 1.5px danger` |
| Textarea | Radius 12, min-height 120 (contact message 240; ≤600: 150), `resize: none` |
| Placeholder | `ink-4` |
| Submit | Primary button, full width |

## 8. Header

| | Value |
|---|---|
| Height | 56 px (`--head-h`) |
| Behaviour | `position: sticky; top: 0; z-index: 100`. It never hides on scroll |
| Background | `header-bg` (82 % opaque) with `backdrop-filter: saturate(180%) blur(18px)` |
| Bottom edge | `box-shadow: inset 0 -1px 0 hair` |
| Logo | 24 px mark plus 15 px / 600 wordmark, gap 8 |
| Nav links | 32 px high, padding 0 11, radius 8, 14 px / 500, ink-2; hover: `fill` background and ink; active: ink |
| CTA | Small primary button (32 px, radius 9, 13.5 px), margin-left 6 |
| Mobile (≤1000) | Links collapse into a 36 px round menu button. The menu drops down (`menuDrop` .22s ease-out: from opacity 0 and −8 px). Rows are 48 px / 16 px with hairline dividers; page scroll is locked while it's open |
| Skip link | Fixed top-left, ink background, white 13 px, radius 10; hidden above the screen until focused |

## 9. Tech-badge marquee

| | Value | Status |
|---|---|---|
| Placement | Full-width strip directly under the hero, `canvas` background, hairlines top and bottom | Exact |
| Padding | 18 px vertical (≤1000: 10 px) | Exact |
| Item | Logo (16 px) + name, 14 px / 500 ink (≤1000: 13 px), gap 9 px | Exact |
| Gap between items | 40 px (≤1000: 28 px), also as trailing padding per group | Exact |
| Motion | Reference: 8 copies, `translateX(-12.5%)`. Ours: 4 copies, `translateX(-25%)` (still exactly one copy, same **16 s, linear, infinite** speed), for less rendering work | Adapted (perf) |
| Direction | Right to left | Exact |
| Pause on hover | Yes (`animation-play-state: paused` on `:hover`) | Exact |
| Reduced motion | No animation; items wrap onto lines, shown once | Exact |
| Accessibility | Copies 2–8 are `aria-hidden`; logos have empty `alt` | Exact |

Our stack in the strip: Python, Flask, FastAPI, React, JavaScript, HTML5, CSS3, MySQL,
PostgreSQL, SQLite, Git, REST APIs (PRD §1).

## 10. Motion

| Effect | Value | Status |
|---|---|---|
| Scroll reveal | From opacity 0 and +14 px down, to rest over `.5s` (opacity and transform), once per element | Exact |
| Card hover lift | −2 px, `.18s` | Exact |
| Button background | `.15s` | Exact |
| Menu drop | `.22s ease-out`, from −8 px | Exact |
| Fade in | `.2s ease-out` | Exact |
| Spinner | `.8s linear infinite` rotation | Exact |
| Counters | Not on the reference (stats render as text). Ours count up once on scroll over ~1.2 s (PRD) | Chosen |
| Reduced motion | Everything above is switched off; content shows in its final state | Exact (+ ours) |

## 11. Dark mode

**The reference has no dark mode** (no `prefers-color-scheme` rules, no `.dark` class). The PRD
asks for one (FR-13, P1), so the dark column in §1 is my own design, built on Apple's dark grey
ramp to match the light one.

- **Default:** follows the system setting.
- **Override:** `html[data-theme="light" | "dark"]`, set from `localStorage` by a small script
  in `index.html` before first paint, so there's no flash of the wrong theme.
- **No JavaScript:** a `@media (prefers-color-scheme: dark)` fallback applies the same colours.

## 12. Logo

My own mark, not derived from mrbayo.dev's logo:

- **Mark:** a 24 px rounded square (radius ≈7 px) in `accent`, with "AO" in white at weight 700
  (bolder than the 600 headings so the initials hold up at 24 px).
- **Wordmark:** "Oluwatomiwa" at 15 px / 600 in ink, gap 8 px, as in the reference header.

The component is `components/ui/Logo.tsx`, and `public/favicon.svg` uses the same mark.
