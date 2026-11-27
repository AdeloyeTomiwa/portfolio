import { type MarqueeItem, TechMarquee } from '@/components/ui'

// The hero badge strip (PRD §1). A fixed list: it shows the core stack at a glance, while the
// Skills section further down is the full, API-driven list.
const STACK: MarqueeItem[] = [
  { name: 'Python' },
  { name: 'Flask' },
  { name: 'FastAPI' },
  { name: 'React' },
  { name: 'JavaScript' },
  { name: 'TypeScript' },
  { name: 'HTML5' },
  { name: 'CSS3', icon: 'css' },
  { name: 'MySQL' },
  { name: 'PostgreSQL' },
  { name: 'SQLite' },
  { name: 'Git' },
]

export function TechStrip() {
  return <TechMarquee items={STACK} />
}
