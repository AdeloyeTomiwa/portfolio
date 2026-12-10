import type { ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'

import {
  Badge,
  Button,
  Card,
  CardAction,
  CardBody,
  CardFooter,
  CardMedia,
  CardMeta,
  CardTags,
  CardText,
  CardTitle,
  Container,
  Input,
  Logo,
  LogoMark,
  Section,
  Select,
  Skeleton,
  SkeletonCard,
  Tag,
  TechMarquee,
  Textarea,
  ThemeToggle,
} from '@/components/ui'
import { Markdown } from '@/components/projects/Markdown'

/** Internal page for checking every UI component in light and dark. Not linked or indexed. */
export default function StyleguidePage() {
  return (
    <>
      <Helmet>
        <title>Styleguide · Oluwatomiwa Adeloye</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="sticky top-0 z-[100] bg-[var(--header-bg)] shadow-[inset_0_-1px_0_var(--hair)] backdrop-blur-[18px] backdrop-saturate-[1.8]">
        <Container className="flex h-[var(--head-h)] items-center justify-between gap-4">
          <a href="/" aria-label="Home">
            <Logo />
          </a>
          <ThemeToggle />
        </Container>
      </header>

      <main>
        <Section
          eyebrow="Design system"
          title="Styleguide"
          description="Every base component, built from docs/STYLE.md. Switch the theme in the header."
        >
          <Group title="Logo">
            <div className="flex flex-wrap items-center gap-8">
              <Logo />
              <LogoMark className="size-12" title="Profile photo" />
              <LogoMark className="size-6" title="Profile photo, 24px" />
            </div>
          </Group>
        </Section>

        <Section tone="soft" title="Colours" align="start">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {SWATCHES.map(([name, note]) => (
              <div key={name} className="overflow-hidden rounded-card bg-surface shadow-card">
                <div className="h-14" style={{ background: `var(--${name})` }} />
                <div className="px-3 py-2">
                  <p className="font-mono text-xs text-ink">--{name}</p>
                  <p className="text-xs text-ink-3">{note}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Typography" align="start">
          <div className="flex flex-col gap-6">
            <Specimen label="Hero h1 · 54 / 34 · 600 · −0.02em">
              <p className="text-[31px] leading-[1.08] font-semibold tracking-[-0.02em] text-balance min-[381px]:text-[34px] lg:text-[54px]">
                I build fast, secure web apps with Python and React.
              </p>
            </Specimen>
            <Specimen label="Hero lead · 18 / 16 · ink-3">
              <p className="max-w-[42ch] text-base text-ink-3 lg:text-lg">
                Full Stack Software Engineer in Lagos, Nigeria. Open to remote and on-site roles.
              </p>
            </Specimen>
            <Specimen label="Section h2 · 28 / 24 · 600 · −0.02em">
              <p className="text-2xl font-semibold tracking-[-0.02em] sm:text-[28px]">
                Things I have built
              </p>
            </Specimen>
            <Specimen label="About · 16 / 1.6 · ink-2">
              <p className="max-w-prose text-base leading-[1.6] text-ink-2">
                I lead backend work on web applications, with a focus on scalable APIs and fast
                databases. My ISO 27001 and ISO 9001 background means security and quality are built
                in.
              </p>
            </Specimen>
            <Specimen label="Body · 15 / 1.5">
              <p>The quick brown fox jumps over the lazy dog. 0123456789</p>
            </Specimen>
            <Specimen label="Stat value · 28 / 24 · tabular">
              <p className="text-2xl leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums sm:text-[28px]">
                25%
              </p>
            </Specimen>
            <Specimen label="Eyebrow · 14 · 500 · accent-ink">
              <span className="text-sm font-medium text-accent-ink">
                Full Stack Software Engineer
              </span>
            </Specimen>
            <Specimen label="Mono · JetBrains Mono">
              <code className="font-mono text-sm">GET /api/v1/projects?visible=true</code>
            </Specimen>
          </div>
        </Section>

        <Section tone="soft" title="Buttons" align="start">
          <Group title="Variants (md)">
            <Row>
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">All projects</Button>
              <Button variant="ghost" arrow={false}>
                Ghost, no arrow
              </Button>
            </Row>
          </Group>
          <Group title="Sizes">
            <Row>
              <Button size="sm">Hire me</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">See my work</Button>
              <Button size="lg" variant="secondary">
                Hire me
              </Button>
            </Row>
          </Group>
          <Group title="As links">
            <Row>
              <Button href="#buttons-demo">Anchor (#)</Button>
              <Button href="/" variant="secondary">
                Router link (/)
              </Button>
              <Button href="https://github.com/AdeloyeTomiwa" target="_blank" variant="ghost">
                External, new tab
              </Button>
            </Row>
          </Group>
          <Group title="States">
            <Row>
              <Button disabled>Disabled</Button>
              <Button loading>Sending…</Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </Row>
          </Group>
          <Group title="Hero pair (full width in a 2-column grid)">
            <div id="buttons-demo" className="grid max-w-[440px] grid-cols-2 gap-3">
              <Button size="lg" fullWidth href="#projects">
                See my work
              </Button>
              <Button size="lg" fullWidth variant="secondary" href="#contact">
                Hire me
              </Button>
            </div>
          </Group>
        </Section>

        <Section
          id="projects"
          title="Cards"
          description="Linked cards lift on hover. Text clamps to 3 lines (2 on phones)."
          footer={
            <Button variant="ghost" href="#projects">
              All projects
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            <Card href="/" label="EK-Hub Speakers case study">
              <CardMedia />
              <CardBody>
                <CardTitle>EK-Hub Speakers</CardTitle>
                <CardText>
                  E-commerce store for subwoofers, sound bars and smart speakers, with secure
                  checkout and payments, built on Python and Flask.
                </CardText>
                <CardTags>
                  <Tag label="Python" />
                  <Tag label="Flask" />
                </CardTags>
                <CardFooter>
                  <Badge tone="accent">Featured</Badge>
                  <CardAction>Open</CardAction>
                </CardFooter>
              </CardBody>
            </Card>
            <Card href="/" label="Healthcare & Co case study">
              <CardMedia />
              <CardBody>
                <CardTitle>Healthcare &amp; Co</CardTitle>
                <CardText>Fitness web application built with Flask, Jinja and MySQL.</CardText>
                <CardTags>
                  {['Python', 'Flask', 'Jinja', 'MySQL', 'HTML', 'CSS', 'JavaScript'].map((t) => (
                    <Tag key={t} label={t} />
                  ))}
                </CardTags>
                <CardFooter>
                  <CardMeta>Feb – May 2024</CardMeta>
                  <CardAction>Open</CardAction>
                </CardFooter>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <CardTitle>Static card</CardTitle>
                <CardText>
                  No link, so no hover lift. Tags without a known logo show text only.
                </CardText>
                <CardTags>
                  <Tag label="REST APIs" />
                  <Tag label="Agile Scrum" />
                  <Tag label="SQLite" />
                </CardTags>
              </CardBody>
            </Card>
          </div>

          <Group title="Stats panel" className="mt-10">
            <dl className="mx-auto grid max-w-stats grid-cols-3 overflow-hidden rounded-card bg-surface shadow-card">
              {[
                ['25%', 'Increase in user engagement'],
                ['30%', 'Faster response times'],
                ['4', 'Projects shipped'],
              ].map(([value, label], i) => (
                <div
                  key={label}
                  className={
                    'relative flex min-w-0 flex-col px-2.5 py-3.5 text-center sm:px-5 sm:py-[18px] sm:text-left' +
                    (i > 0
                      ? ' before:absolute before:inset-y-3.5 before:left-0 before:w-px before:bg-hair'
                      : '')
                  }
                >
                  <dt className="order-2 mt-1 text-[11.5px] leading-[1.3] text-ink-3 sm:text-[13px]">
                    {label}
                  </dt>
                  <dd className="text-2xl leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums sm:text-[28px]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Group>
        </Section>

        <Section tone="soft" title="Tags and badges" align="start">
          <Group title="Tags">
            <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
              {[
                'Python',
                'FastAPI',
                'Flask',
                'React',
                'TypeScript',
                'PostgreSQL',
                'MySQL',
                'SQLite',
                'Git',
                'CSS3',
              ].map((t) => (
                <Tag key={t} label={t} />
              ))}
            </ul>
          </Group>
          <Group title="Badges">
            <Row>
              <Badge>Neutral</Badge>
              <Badge tone="accent">Featured</Badge>
              <Badge tone="success">Live</Badge>
              <Badge tone="danger">Archived</Badge>
            </Row>
          </Group>
        </Section>

        <Section title="Form fields" align="start">
          <form
            className="grid max-w-2xl gap-x-4 sm:grid-cols-2"
            onSubmit={(e) => e.preventDefault()}
          >
            <Input label="Name" placeholder="Ada Lovelace" autoComplete="name" />
            <Input label="Email" type="email" placeholder="you@company.com" autoComplete="email" />
            <Input label="Company or website" aside="Optional" placeholder="https://" />
            <Select
              label="What is this about?"
              placeholder="Choose one"
              options={[
                { value: 'Full-time role', label: 'Full-time role' },
                { value: 'Freelance project', label: 'Freelance project' },
                { value: 'Collaboration', label: 'Collaboration' },
                { value: 'Other', label: 'Other' },
              ]}
            />
            <Textarea
              className="sm:col-span-2"
              label="Message"
              placeholder="Tell me about the role or project"
              maxLength={5000}
              showCount
              hint="Up to 5,000 characters."
            />
            <Input
              label="With an error"
              defaultValue="not-an-email"
              error="Enter a valid email address."
            />
            <Input label="Disabled" defaultValue="Can't edit" disabled />
            <div className="sm:col-span-2">
              <Button type="submit" size="lg" fullWidth>
                Send message
              </Button>
            </div>
          </form>
        </Section>

        <Section tone="soft" title="Skeletons" align="start">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <div className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card">
              <Skeleton shape="circle" className="size-16" />
              <Skeleton shape="text" className="w-2/3 text-lg" />
              <Skeleton shape="text" className="w-full" />
              <Skeleton shape="text" className="w-5/6" />
            </div>
          </div>
        </Section>

        <Section title="Case-study Markdown" align="start">
          <div className="max-w-[760px]">
            <Markdown>{MARKDOWN_SAMPLE}</Markdown>
          </div>
        </Section>

        <section aria-label="Marquee demo" className="py-16">
          <Container>
            <h2 className="mb-4 text-2xl tracking-[-0.02em] sm:text-[28px]">Tech marquee</h2>
            <p className="mb-6 text-ink-3">
              16s loop, right to left, pauses on hover. Static with reduced motion.
            </p>
          </Container>
          <TechMarquee items={HERO_STACK.map((name) => ({ name }))} />
        </section>
      </main>
    </>
  )
}

const MARKDOWN_SAMPLE = `## Problem

The checkout endpoint took **900 ms** at peak. Inline \`code\` and a [link](https://fastapi.tiangolo.com).

- Indexed the orders table
- Cached product lookups

\`\`\`python
@router.get("/projects/{slug}")
def get_project(slug: str, db: DbSession) -> ProjectRead:
    project = content.get_project_by_slug(db, slug)
    if project is None:
        raise HTTPException(404, "Project not found")
    return ProjectRead.model_validate(project)
\`\`\`

\`\`\`ts
export const useProject = (slug: string) =>
  useQuery({ queryKey: ['projects', slug], queryFn: () => apiGet<Project>(\`/projects/\${slug}\`) })
\`\`\`

<script>alert('raw HTML is dropped')</script>

| Metric | Before | After |
|---|---|---|
| p95 latency | 900 ms | 630 ms |

> Quotes look like this.
`

const HERO_STACK = [
  'Python',
  'Flask',
  'FastAPI',
  'React',
  'JavaScript',
  'HTML5',
  'CSS3',
  'MySQL',
  'PostgreSQL',
  'SQLite',
  'Git',
  'REST APIs',
]

const SWATCHES: Array<[string, string]> = [
  ['canvas', 'Page background'],
  ['soft', 'Grey sections'],
  ['surface', 'Cards'],
  ['fill', 'Inputs, secondary'],
  ['fill-hover', 'Secondary hover'],
  ['ink', 'Text'],
  ['ink-2', 'Labels, tags'],
  ['ink-3', 'Muted text'],
  ['ink-4', 'Placeholders'],
  ['hair', 'Dividers'],
  ['accent', 'Primary button'],
  ['accent-hover', 'Primary hover'],
  ['accent-ink', 'Links, eyebrows'],
  ['accent-soft', 'Accent badge'],
  ['danger', 'Errors'],
]

function Group({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className ?? 'mt-8 first:mt-0'}>
      <h3 className="mb-3 text-[13px] font-semibold tracking-normal text-ink-3">{title}</h3>
      {children}
    </div>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>
}

function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-hair pb-5 last:border-0">
      <p className="mb-2 font-mono text-xs text-ink-3">{label}</p>
      {children}
    </div>
  )
}
