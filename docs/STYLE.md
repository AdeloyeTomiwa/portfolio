# Style guide

Visual system for Adeloye Oreoluwa Oluwatomiwa's portfolio ("SpeedLord"). The look is inspired by
[stephcrown.com](https://www.stephcrown.com): a dark, quiet single column, big lightly weighted
headings with a muted greeting, uppercase letter-spaced labels, flat hairline cards and a
monochrome tech stack. Its own touches are the **yellow and purple** palette and a live **3D
particle globe** behind every page (site, admin and `/styleguide`). All content, the logo and the
photo are mine. Nothing is copied from the reference's code or assets.

**Code.** Tokens live in `frontend/src/styles/tokens.css` (CSS variables, dark by default and a
light theme), are mapped to Tailwind in `frontend/src/index.css` (`@theme inline`) and are used
by the components in `frontend/src/components/ui`. You can see them all at **`/styleguide`**.
Components never use raw hex; colour comes only from tokens.

---

## 1. Colour

**Two brand colours only.** Yellow fills things you click or should notice (primary buttons,
the "Hire me" CTA, big numbers on dark, focus rings on dark, active-nav underline). Purple is
for text accents (eyebrows, links, "Featured" badges, markers) and the background glow.
Everything else is a purple-tinted neutral ramp. Status colours stay inside the palette:
problems are yellow (dark) / dark yellow-brown text (light), success is purple, and both always
come with text, never colour alone.

| Token | Dark (default) | Light | Use |
|---|---|---|---|
| `--canvas` | `#0c0a12` | `#fbfaff` | Page background |
| `--soft` | `#110e19b3` | `#f3effbcc` | Banded sections (translucent so the 3D shows through) |
| `--surface` / `--surface-solid` | `#16121fe6` / `#16121f` | `#ffffffeb` / `#ffffff` | Cards, panels / code blocks |
| `--fill` / `--fill-hover` | `#221c2e` / `#2c2440` | `#efeaf8` / `#e5ddf4` | Secondary buttons, inputs |
| `--ink` … `--ink-4` | `#f5f3fa` `#d9d3e6` `#a99fbd` `#6f6683` | `#17111f` `#3d3350` `#5f5475` `#9d93ad` | Text, strongest to faintest |
| `--hair` | `#ffffff14` | `#17111f14` | 1 px dividers |
| `--accent` / `--accent-hover` | `#facc15` / `#fde047` | same | Yellow fills |
| `--accent-on` | `#15111c` | `#17111f` | Text on yellow |
| `--accent-ink` | `#c4b5fd` | `#6d28d9` | Purple text accents |
| `--accent-soft` | `#a78bfa24` | `#7c3aed14` | Badge backgrounds |
| `--highlight` | `#facc15` | `#6d28d9` | Stat numbers (yellow fails contrast on white) |
| `--focus` | `#facc15` | `#6d28d9` | `:focus-visible` outline |
| `--danger*` | yellow | `#ca8a04` / ink `#854d0e` | Errors, destructive actions |
| `--success*` | purple | purple | Success messages and toasts |
| `--bg3d-purple` / `--bg3d-yellow` | `#a78bfa` / `#facc15` | `#7c3aed` / `#eab308` | 3D globe points |

**Contrast (WCAG AA needs 4.5:1).** Computed from the values above; axe also checks both themes
in `e2e/a11y.spec.ts`.

| Pair | Dark | Light |
|---|---|---|
| `ink` on `canvas` | 17.9:1 | 17.8:1 |
| `ink-3` on `canvas` / `surface` | 7.8 / 7.3:1 | 6.7 / 7.0:1 |
| `ink-2` on `fill` | 11.3:1 | 10.0:1 |
| `accent-on` on `accent` / `accent-hover` | 12.1 / 14.1:1 | 12.1 / 14.0:1 |
| `accent-ink` on `canvas` / `surface` | 10.7 / 10.0:1 | 6.8 / 7.1:1 |
| `highlight` on `surface` | 12.0:1 | 7.1:1 |
| `danger-ink` on `surface` | 14.0:1 | 6.9:1 |
| `focus` on `canvas` | 12.8:1 | 6.8:1 |

`ink-4` is only for placeholders, disabled states and decoration, never body text.

**Tech logos** (marquee, tags, skills) are monochrome Simple Icons drawn in `currentColor`
(purple `accent-ink`), so no third-party brand colour enters the page.

## 2. Typography

- **Fonts:** Inter Variable (self-hosted) for everything, JetBrains Mono Variable for code.
- **Headings:** h1–h3 weight 500, letter spacing −0.02em, line height 1.15. The hero h1 reads
  "Hi, I'm {name}" with the greeting in `ink-3` and uses `text-wrap: balance`.
- **Eyebrows / labels:** uppercase, 12 px, letter spacing 0.14em, `accent-ink`. Nav links,
  footer links, tech-stack items and skill group headings use the same uppercase treatment
  (0.12em).
- **Body:** 15–17 px, `ink-2` / `ink-3`; card text clamps to 3 lines at 14 px.
- Form fields use 16 px text on small screens so iOS doesn't zoom.

## 3. Layout

- **One column**, `--content-width` = `--hero-width` = 760 px, sections left-aligned.
- **Hero:** eyebrow (yellow dot + title), h1, lead with location, inline GitHub / LinkedIn
  links, "See my work" (primary) and "Hire me" (secondary). Photo on the right in a conic
  purple→yellow ring with a soft glow (120 / 160 / 176 px).
- **Projects:** 2-column card grid from 601 px, 1 column below, gap 12 px.
- **Experience:** vertical timeline; tech roles get a yellow dot, others a hollow one.
- **Testimonials** (after Experience): one column of cards, each with the person's photo
  (initials if none), name, "title, company", how we worked together, their words, the month
  and a "View on LinkedIn" link so visitors can verify them. The section and its nav/footer
  links only appear once a visible testimonial exists; add real ones in the admin only.
- **Recommend my work** (`/recommend`, linked from the footer, contact and testimonials
  sections): people submit their own testimonial (name, title, company, relationship, words,
  LinkedIn, private email, consent). Honeypot + Turnstile + 3/hour/IP. It arrives hidden, the
  owner is emailed, and it goes live when made visible in Admin > Testimonials.
- **Footer:** hairline, uppercase link row + social icons, then "© year {name}" and the
  SpeedLord mark.
- Breakpoints: `sm` 601 px, `lg` 1001 px. Anchor offset = header height + 12 px.

## 4. Shape and elevation

| Token | Value | Used on |
|---|---|---|
| `--r-card` | 4 px | Cards, panels |
| `--r-field` | 6 px | Inputs |
| `--r-nav` | 6 px | All buttons, nav items |
| `--elev-card` | 1 px hairline ring | Cards at rest |
| `--elev-card-hover` | purple ring + purple drop glow | Linked cards on hover (with −2 px lift) |
| `--elev-float` | soft drop + hairline | Menus, dialogs, toasts |

## 5. Components

- **Buttons:** primary = yellow with dark text; secondary = `fill` with a hairline; ghost =
  purple text link ending in "›". Sizes `sm` 32 px, `md` 40 px, `lg` 44 px.
- **Cards:** `surface`, hairline, media 16/9 (placeholder = purple→yellow gradient), body
  `p-5 sm:p-6`, uppercase tech stack separated by `·` (CSS, so each item is its own element),
  footer row with dates and "Live ↗ / Case study ›" above a hairline.
- **Fields:** `fill` background, 6 px radius, focus ring `--focus-ring`, invalid ring `--danger`.
- **Header:** sticky, 56 px, `header-bg` with blur; uppercase links with a yellow underline on
  the active section; small yellow "Hire me". Mobile: menu button, dropdown on `--elev-float`.
- **Admin:** same tokens and 3D background; frosted sidebar, active item marked with a yellow
  inset bar, unread badge yellow with dark text, toasts purple (success) / yellow (error).
- **Code blocks:** `surface-solid`, a palette-only highlight.js theme in `markdown.css`.

## 6. 3D background (`components/ui/Background3D.tsx`)

- A fixed, `pointer-events: none` layer behind everything (`-z-10`), mounted once in `App.tsx`.
- Two radial glows (purple top-left, yellow bottom-right) plus a canvas 2D perspective
  **particle globe**: 620 points on a Fibonacci sphere (360 on small screens), every 7th point
  yellow, two tilted orbit rings and a faint spiral wireframe, depth-shaded.
- Slow spin, slight tilt toward the pointer and drift on scroll. On desktop it sits beside the
  760 px column (cropped at the edge) so it never covers text; on mobile it is centred and faint.
- Opacity 60 % (35 % below `lg`); light theme 45 % / 25 %.
- **Performance:** device pixel ratio capped at 1.5, paused while the tab is hidden.
- **Reduced motion:** a single still frame, no animation.
- **Pre-rendering / hydration:** renders only on the client (`useSyncExternalStore` returns
  false on the server and while `isPrerendering()`), so nothing is baked into the HTML.
- Colours are read from the `--bg3d-*` tokens and re-read when `data-theme` changes.

## 7. Motion

Scroll reveal (opacity + 14 px, 0.5 s, once), card lift (−2 px, 0.18 s), button colour
(0.15 s), menu drop (0.22 s), marquee (16 s linear, pauses on hover), stat count-up (~1.2 s,
once), the 3D globe. **Reduced motion** switches all of it off and shows final states.

## 8. Themes

- **Default: dark.** `html[data-theme="light"]` switches to light. The choice (light, dark or
  system) is stored in `localStorage` and applied by a script in `index.html` before first
  paint, so there is no flash. Without JavaScript the page is dark.
- Theme switches: the site header (toggle) and the admin sidebar (Light / System / Dark).

## 9. Logo

- **Mark:** my photo in a circle (`public/avatar-96.webp`); favicons are the same photo.
- **Wordmark:** "SpeedLord" next to it. Page titles, the footer and the OG image keep the full
  name. Component: `components/ui/Logo.tsx`.
