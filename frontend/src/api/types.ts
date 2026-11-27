/** Response types for the public API. Mirror backend/app/schemas (Read schemas). */

interface ReadMeta {
  id: number
  created_at: string
  updated_at: string
}

interface Ordered {
  order: number
  visible: boolean
}

export interface Health {
  status: 'ok' | 'degraded'
  version: string
  database: 'ok' | 'error'
}

export interface Profile extends ReadMeta {
  name: string
  title: string
  headline: string
  about: string
  location: string
  email: string
  github_url: string | null
  linkedin_url: string | null
  photo_url: string | null
  cv_url: string | null
}

export interface Stat extends ReadMeta, Ordered {
  label: string
  value: number
  suffix: string
}

/** GET /projects (cards): everything except the Markdown body. */
export interface ProjectSummary extends ReadMeta, Ordered {
  slug: string
  title: string
  summary: string
  role: string | null
  tech_stack: string[]
  live_url: string | null
  repo_url: string | null
  images: string[]
  metrics: string[]
  featured: boolean
  start_date: string | null // ISO date
  end_date: string | null
}

/** GET /projects/{slug}: the card fields plus the Markdown case study. */
export interface Project extends ProjectSummary {
  body: string
}

export interface Experience extends ReadMeta, Ordered {
  company: string
  role: string
  start_date: string
  end_date: string | null // null = present
  bullets: string[]
  is_tech: boolean
}

export interface Skill extends ReadMeta, Ordered {
  name: string
  category: string
  icon_slug: string | null
}

export interface SkillGroup {
  category: string
  skills: Skill[]
}

export interface Education extends ReadMeta, Ordered {
  institution: string
  qualification: string
  kind: 'degree' | 'certificate'
  start_date: string | null
  end_date: string | null
}
