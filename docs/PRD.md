# PRD: Oluwatomiwa Adeloye Portfolio (React + Python)

Nov 26, 2026 · @SL

## Overview

We will build a personal portfolio site for **Adeloye Oreoluwa Oluwatomiwa**, Full Stack Software Engineer based in Lagos, using a **React** frontend and a **Python (FastAPI)** backend. It uses the same single-page layout as [mrbayo.dev](https://mrbayo.dev), filled with content from Oluwatomiwa's CV. Its job is to turn a visit from a recruiter or client into a contact request or a hire inquiry.

**Problem.** Today the CV is a PDF and the work lives in GitHub and LinkedIn. Nothing ties the backend experience (Flask, APIs, database tuning) and the measurable results (25% engagement lift, 30% faster responses) together in one place someone can browse in two minutes.

**Goals**

1. Present Oluwatomiwa as a backend-leaning full stack engineer with proof: projects, metrics, and code.
2. Generate inbound leads through a working contact form and a clear "Hire me" path.
3. Show the stack in action: the site itself is a React + Python project worth linking from the CV.
4. Let the owner update projects, experience and skills from an admin panel, without code changes.

**Success metrics (first 90 days after launch)**

| Metric | Target |
| --- | --- |
| Lighthouse performance, accessibility, SEO | 90+ each, mobile |
| Contact form submissions | 10+ genuine inquiries |
| "Download CV" clicks | 50+ |
| Bounce rate | Under 55% |
| Time to first byte (API) | Under 300 ms (p95) |
| Uptime | 99.5% |

## Target audience

The main visitor is a technical recruiter or hiring manager who decides in under two minutes whether to reach out.

| Persona | What they want | What the site must give them |
| --- | --- | --- |
| Recruiter / hiring manager | Fit for a backend or full stack role | Title, stack, years, metrics, CV download, contact in one scroll |
| Engineering lead | Code quality and depth | GitHub links, case studies with architecture and tech choices |
| SME client (e.g. e-commerce owner) | Someone to build or maintain their site | Shipped work like EK-Hub Speakers, "Hire me" form, response time |
| Collaborator / peer | Contact and socials | GitHub, LinkedIn, email |

## Scope

The structure follows mrbayo.dev: one long page, hero, stats, projects, contact and a footer that repeats the links. The content comes from the CV. Paid source code and e-books are left out of v1 because the CV has none to sell.

| mrbayo.dev section | This portfolio | Release |
| --- | --- | --- |
| Hero: title, photo, "See my work" / "Hire me", tech badge strip | Same, with "Full Stack Software Engineer" and the CV stack | v1 |
| Stats counters | Real numbers: years in tech, projects shipped, 25% / 30% metrics | v1 |
| Things I have built | EK-Hub Speakers, ResuGlow, Healthcare & Co, this portfolio | v1 |
| (not on mrbayo.dev) | Experience timeline, skills, education and certifications | v1 |
| Find me online | GitHub, LinkedIn, email | v1 |
| Let's work together (contact form) | Same, with a 5,000-character limit and spam protection | v1 |
| Support the work (tips) | Left out | Later, optional |
| Source code and e-books for sale | Left out | Later, optional |
| Classes | Left out | Not planned |

**In scope for v1:** public site, contact form with email alert, CV download, admin panel to edit content, SEO, analytics, deployment.

**Out of scope for v1:** payments, user accounts for visitors, blog, multi-language.

## Site map and content

The site is a single page with anchor navigation, plus one detail page per project and a hidden admin area.

**Navigation bar:** Projects · Experience · Skills · Contact · "Download CV" link · "Hire me" button. It stays at the top while scrolling and has a skip-to-content link.

1. **Hero**
   - Name: Adeloye Oreoluwa Oluwatomiwa
   - Title: Full Stack Software Engineer
   - Headline (draft): "I build fast, secure web apps with Python and React."
   - Sub-line: Lagos, Nigeria · open to remote and on-site roles
   - Buttons: "See my work" (scrolls to Projects), "Hire me" (scrolls to Contact)
   - Profile photo
   - Scrolling badge strip: Python, Flask, FastAPI, React, JavaScript, HTML5, CSS3, MySQL, PostgreSQL, SQLite, Git, REST APIs
2. **Stats** (counters that animate once on scroll)
   - 25% rise in user engagement
   - 30% faster response times after database tuning
   - 50% gain in security compliance
   - Projects shipped (number set in admin; no "0+" placeholders at launch)
3. **About** — the CV summary, cut to three sentences: lead backend engineer, scalability and API focus, results above. Mention the ISO 27001 / ISO 9001 background as a security and quality edge.
4. **Things I have built (Projects)** — a card per project with name, one line, stack tags, links (live, GitHub, case study).
   - **EK-Hub Speakers** — e-commerce store for speakers and sound bars. Python, Flask. Checkout, payment integration, maintenance. 25% engagement lift in month one.
   - **ResuGlow** — led a team of 5; feature enhancements, 25% engagement lift, on time and under budget.
   - **Healthcare & Co** — fitness web app. Flask, Jinja, MySQL, HTML, CSS, JavaScript.
   - **This portfolio** — React + FastAPI, with a link to its repo.
5. **Experience** — a vertical timeline, newest first.
   - Full Stack Web Developer & Business Development Officer, AtGlobal Marketing Limited — Sep 2024 to present
   - ISO Coordinator, Ultimate Innovations UK Limited — Aug 2023 to Jan 2024
   - Beyond ICE 3 Installer, Beaconade Network Limited — Apr 2023 to Jul 2023
   - ISO Internal Auditor, YIN Consult — Mar 2022 to Mar 2023
   - Computer Science Teacher, Folbim High School — Apr 2021 to Dec 2021
   - Each entry shows 2–3 bullets; tech roles first and expanded, non-tech roles short.
6. **Skills** — grouped chips: Languages (Python, JavaScript); Frontend (React, HTML5, CSS3, jQuery); Backend (Flask, FastAPI, REST APIs); Databases (MySQL, PostgreSQL, SQLite); Tools and methods (Git, Agile Scrum and Kanban); Soft skills (leadership, communication, project management, strategic planning).
7. **Education and certifications**
   - Graduate Certificate in Web Application Development, Moat Academy for Developers (Feb–May 2024)
   - Bachelor in Computer System and Software, Ecole Supérieure des Technologies et de Gestion, Benin Republic (2018–2022)
   - ISO 9001 QMS Implementation, YIN Consult (Mar 2023)
   - NYSC Discharge Certificate (Mar 2023)
8. **Find me online** — GitHub (github.com/AdeloyeTomiwa), LinkedIn, email.
9. **Let's work together (Contact)** — name, email, company/website (optional), budget or role type (dropdown), message (max 5,000 characters with live counter), send button. Email shown in a form bots cannot scrape. Phone number only on the CV download, not on the page.
10. **Footer** — repeats the nav links, socials, copyright year.

**Project detail page** (`/projects/:slug`): problem, role, stack, architecture notes, screenshots, results, links.

## Functional requirements

P0 items must ship in v1; P1 items ship in v1 if time allows; P2 items come later.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | All public content (profile, stats, projects, experience, skills, education, socials) loads from the API, not hard-coded | P0 |
| FR-2 | Smooth-scroll anchor navigation with the active section highlighted | P0 |
| FR-3 | Contact form checks fields on the client and server, saves the message, and emails the owner | P0 |
| FR-4 | Contact form blocks spam with a honeypot field, rate limiting (5 per IP per hour) and Cloudflare Turnstile | P0 |
| FR-5 | Visitor sees a success or error message after sending; the form clears on success | P0 |
| FR-6 | "Download CV" serves the latest PDF uploaded in admin and counts downloads | P0 |
| FR-7 | Project cards link to a detail page with case-study content and screenshots | P0 |
| FR-8 | Admin login (owner only) with JWT, password hashing and short-lived tokens | P0 |
| FR-9 | Admin can create, edit, reorder, hide and delete projects, experience, skills, stats and education | P0 |
| FR-10 | Admin inbox lists contact messages, marks them read, archives them | P0 |
| FR-11 | Admin can upload images and the CV PDF (max 5 MB, type-checked) | P0 |
| FR-12 | SEO: page titles, meta descriptions, Open Graph and Twitter cards, sitemap.xml, robots.txt, JSON-LD Person schema, locale en_NG | P0 |
| FR-13 | Light and dark mode, following the system setting, with a toggle | P1 |
| FR-14 | Privacy-friendly analytics (page views, CV downloads, "Hire me" clicks) | P1 |
| FR-15 | Auto-reply email to the visitor confirming their message | P1 |
| FR-16 | GitHub stats block (repos, recent activity) pulled from the GitHub API and cached | P2 |
| FR-17 | Blog or notes section | P2 |
| FR-18 | Tips or paid downloads (as on mrbayo.dev) via Paystack, prices in NGN and USD | P2 |

## Non-functional requirements

| Area | Requirement |
| --- | --- |
| Performance | Largest Contentful Paint under 2.5 s on a mid-range phone over 4G; JS bundle under 200 KB gzipped; images in WebP/AVIF, lazy-loaded |
| Accessibility | WCAG 2.1 AA: keyboard navigation, visible focus, alt text, 4.5:1 contrast, reduced-motion respected |
| Security | HTTPS only; CORS limited to the site's domain; security headers (CSP, HSTS); secrets in env vars; SQL via ORM only; admin routes rate-limited |
| Privacy | Contact data used only to reply; messages auto-deleted after 12 months; cookie-free analytics |
| Reliability | 99.5% uptime; daily database backups kept 14 days; health-check endpoint |
| Responsiveness | Works from 320 px phones to 1440 px desktops |
| Maintainability | Typed code (TypeScript, Python type hints); linting (ESLint, Ruff); 70%+ backend test coverage; CI on every push |
| Browser support | Last two versions of Chrome, Safari, Firefox, Edge |

## Technical architecture

A React single-page app talks to one FastAPI service over REST; the API alone reads and writes the database, files and email. The frontend is static and served from a CDN, so the page loads fast even if the API is slow to wake.

```
Visitor / Owner -> React frontend (Vercel CDN) -> REST/JSON -> FastAPI backend (Render/Railway)
                                                                  |-> PostgreSQL (content, messages)
                                                                  |-> Cloudinary (images, CV PDF)
                                                                  |-> Resend (contact emails)
```

**Stack**

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, Framer Motion | Fast builds, typed forms, cached API calls |
| SEO | react-helmet-async; pre-render the home and project pages at build time (vite-plugin-ssr or a prerender step) | Crawlers and link previews see real content |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, Uvicorn | Matches the CV (Python, REST APIs); auto-generated OpenAPI docs |
| Auth | JWT (access 15 min, refresh 7 days), passlib bcrypt | Owner-only admin |
| Database | PostgreSQL (Neon or Supabase free tier); SQLite for local dev | Both are on the CV |
| Media | Cloudinary for images and the CV PDF | Resizing and CDN built in |
| Email | Resend (or SMTP) | Contact alerts and auto-replies |
| Spam | Cloudflare Turnstile, slowapi rate limits, honeypot | Free and invisible to most visitors |
| Hosting | Vercel (frontend), Render or Railway (API, Docker) | Free or low-cost tiers |
| CI/CD | GitHub Actions: lint, test, build, deploy on merge to main | Shows engineering practice |
| Testing | Pytest + httpx (API), Vitest + Testing Library (UI), Playwright (smoke) | |

**API endpoints** (prefix `/api/v1`)

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | /profile | Public | Name, title, headline, about, socials, CV link |
| GET | /stats | Public | Counter values |
| GET | /projects | Public | Visible projects, ordered |
| GET | /projects/{slug} | Public | One project with case study |
| GET | /experience | Public | Timeline entries |
| GET | /skills | Public | Skills grouped by category |
| GET | /education | Public | Education and certifications |
| POST | /contact | Public, rate-limited | Save a message and send email |
| GET | /cv | Public | Redirect to latest CV, count download |
| POST | /auth/login, /auth/refresh | — | Admin tokens |
| POST, PUT, DELETE | /admin/{resource} | Admin | Edit any content type |
| GET, PATCH | /admin/messages | Admin | Inbox, mark read, archive |
| POST | /admin/uploads | Admin | Image and PDF upload |
| GET | /health | Public | Uptime checks |

**Data model**

- **Profile** — name, title, headline, about, location, email, github_url, linkedin_url, photo_url, cv_url
- **Stat** — label, value, suffix, order
- **Project** — slug, title, summary, body (Markdown), role, tech_stack[], live_url, repo_url, images[], metrics, featured, visible, order, dates
- **Experience** — company, role, start_date, end_date, bullets[], is_tech, order
- **Skill** — name, category, icon_slug, order
- **Education** — institution, qualification, kind (degree / certificate), start_date, end_date
- **ContactMessage** — name, email, company, topic, message, ip_hash, status (new / read / archived), created_at
- **AdminUser** — email, password_hash, last_login

**Repo layout:** one monorepo with `frontend/` (React) and `backend/` (FastAPI, `app/api`, `app/models`, `app/schemas`, `app/services`, `alembic/`, `tests/`), plus `docker-compose.yml` for local dev.

## Design guidelines

Keep mrbayo.dev's clean, minimal, single-accent look, but give it its own brand colour so it does not read as a copy.

- **Colour:** one accent (proposal: deep teal #0F766E) on white / near-black backgrounds; mrbayo.dev uses maroon, so avoid it.
- **Type:** Inter or Plus Jakarta Sans for text, JetBrains Mono for code and stack tags; body 16–18 px.
- **Layout:** max content width 1120 px, generous white space, 8 px spacing grid, cards with 12 px radius.
- **Badges:** tech logos from Simple Icons, monochrome until hovered.
- **Motion:** small fade-up on scroll and counter animation (Framer Motion); none when the visitor prefers reduced motion.
- **Photo:** a professional headshot, square crop, at least 800 × 800 px.
- **Tone of copy:** first person, short sentences, results with numbers.

## Milestones

v1 takes about six weeks for one developer working part-time.

1. **Week 1 — Setup and design:** repo, CI, wireframes, colour and type, content gathered (photo, screenshots, metrics).
2. **Week 2 — Backend core:** FastAPI app, database models, migrations, public read endpoints, seed data from the CV.
3. **Week 3 — Frontend:** all public sections in React, wired to the API, responsive.
4. **Week 4 — Contact and admin:** contact form with email and spam checks; admin login and content editing; uploads.
5. **Week 5 — Polish:** project detail pages, SEO, analytics, accessibility and performance passes, tests.
6. **Week 6 — Launch:** deploy to production, custom domain and HTTPS, submit sitemap to Google Search Console, add link to CV, LinkedIn and GitHub.

## Risks

| Risk | Mitigation |
| --- | --- |
| Few public projects with screenshots or live links | Write case studies with architecture diagrams; add this portfolio as a flagship project |
| Metrics (25%, 30%, 50%) questioned in interviews | Keep one line per metric on how it was measured |
| Free-tier hosting sleeps and slows the first load | Static frontend on a CDN; keep the API warm with a health ping, or use a paid tier |
| Contact form spam | Honeypot, Turnstile, rate limits |
| Mixed career history reads as unfocused | Lead with tech roles; show ISO work as a security and quality strength |

## Open questions

- [ ] Which domain name? (e.g. oluwatomiwa.dev or adeloye.dev)
- [ ] Are EK-Hub Speakers and ResuGlow public, with live URLs and repos we can link?
- [ ] Should the site target job offers, freelance clients, or both? This changes the hero copy and the contact form fields.
- [ ] Show the phone number on the page, or only in the CV?
- [ ] Is tips or paid downloads (as on mrbayo.dev) wanted later?
- [ ] Note: the CV says "Lead Back-End Engineer" in the summary but "Full Stack Web Developer" at AtGlobal; pick one headline title for the site.
- [ ] Note (added at scaffold): the latest CV adds **Mobile Developer, Crestbeam Nigeria Limited (Aug 2025 – present)** and ends AtGlobal in **July 2025**. The CV wins over the Experience list above.
