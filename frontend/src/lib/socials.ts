import type { Profile } from '@/api'

/** "https://github.com/AdeloyeTomiwa" -> "github.com/AdeloyeTomiwa" (for display). */
export function prettyUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

export interface SocialLink {
  kind: 'github' | 'linkedin'
  label: string
  href: string
  handle: string
}

/** GitHub and LinkedIn from the profile, skipping any that are not set. Email is separate. */
export function socialLinks(profile: Profile | undefined): SocialLink[] {
  if (!profile) return []
  const links: SocialLink[] = []
  if (profile.github_url) {
    links.push({
      kind: 'github',
      label: 'GitHub',
      href: profile.github_url,
      handle: prettyUrl(profile.github_url),
    })
  }
  if (profile.linkedin_url) {
    links.push({
      kind: 'linkedin',
      label: 'LinkedIn',
      href: profile.linkedin_url,
      handle: 'Oluwatomiwa Adeloye',
    })
  }
  return links
}
