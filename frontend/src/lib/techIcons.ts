/**
 * Curated Simple Icons registry. Import icons by name (tree-shaken); never `import * from
 * 'simple-icons'`, which would pull thousands of icons into the bundle.
 * To support a new tech, import its `si*` icon and add it to ICONS (and ALIASES if needed).
 */
import {
  type SimpleIcon,
  siAppstore,
  siCss,
  siDjango,
  siDocker,
  siElementor,
  siFastapi,
  siFlask,
  siGit,
  siGithub,
  siGoogleplay,
  siHtml5,
  siJavascript,
  siJinja,
  siJquery,
  siMysql,
  siNodedotjs,
  siOpenapiinitiative,
  siPostgresql,
  siPydantic,
  siPython,
  siReact,
  siSqlalchemy,
  siSqlite,
  siTailwindcss,
  siTypescript,
  siVite,
  siWoocommerce,
  siWordpress,
} from 'simple-icons'

const ICONS: Record<string, SimpleIcon> = Object.fromEntries(
  [
    siAppstore,
    siCss,
    siDjango,
    siDocker,
    siElementor,
    siFastapi,
    siFlask,
    siGit,
    siGithub,
    siGoogleplay,
    siHtml5,
    siJavascript,
    siJinja,
    siJquery,
    siMysql,
    siNodedotjs,
    siOpenapiinitiative,
    siPostgresql,
    siPydantic,
    siPython,
    siReact,
    siSqlalchemy,
    siSqlite,
    siTailwindcss,
    siTypescript,
    siVite,
    siWoocommerce,
    siWordpress,
  ].map((icon) => [icon.slug, icon]),
)

/** Display names (lower-cased) that differ from a Simple Icons slug. */
const ALIASES: Record<string, string> = {
  css3: 'css',
  html: 'html5',
  js: 'javascript',
  ts: 'typescript',
  'node.js': 'nodedotjs',
  node: 'nodedotjs',
  postgres: 'postgresql',
  'tailwind css': 'tailwindcss',
  tailwind: 'tailwindcss',
  'rest apis': 'openapiinitiative',
  'rest api': 'openapiinitiative',
  'restful api': 'openapiinitiative',
  'google play': 'googleplay',
  'app store': 'appstore',
  'apple app store': 'appstore',
}

/** Find an icon by Simple Icons slug or by display name ("REST APIs", "CSS3", "Node.js"). */
export function findTechIcon(slugOrName: string | null | undefined): SimpleIcon | null {
  if (!slugOrName) return null
  const key = slugOrName.trim().toLowerCase()
  return ICONS[key] ?? ICONS[ALIASES[key] ?? ''] ?? ICONS[key.replace(/[\s.]/g, '')] ?? null
}

/** True if the brand colour is too dark to see on the dark theme (e.g. SQLite, GitHub). */
export function isTooDarkForDarkMode(hex: string): boolean {
  const n = Number.parseInt(hex, 16)
  const channel = (shift: number) => {
    const c = ((n >> shift) & 0xff) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
  return luminance < 0.05
}
