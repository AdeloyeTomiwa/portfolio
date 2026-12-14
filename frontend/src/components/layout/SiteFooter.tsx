import type { ReactNode } from 'react'

import { apiUrl, useProfile, useTestimonials } from '@/api'
import { Container, LogoMark, SocialIcon } from '@/components/ui'
import { track } from '@/lib/analytics'
import { socialLinks } from '@/lib/socials'

/** Footer (STYLE.md §3): uppercase section links and social icons, then the copyright line. */
export function SiteFooter() {
  const { data: profile } = useProfile()
  const { data: testimonials } = useTestimonials()
  const socials = socialLinks(profile)
  const year = new Date().getFullYear()

  return (
    <footer className="render-offscreen pt-10 pb-8">
      <Container>
        <div className="flex flex-col gap-6 border-t border-hair pt-8 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <FooterLink href="/#projects">Projects</FooterLink>
              <FooterLink href="/#experience">Experience</FooterLink>
              {Boolean(testimonials?.length) && (
                <FooterLink href="/#testimonials">Testimonials</FooterLink>
              )}
              <FooterLink href="/#skills">Skills</FooterLink>
              <FooterLink
                href="/#contact"
                onClick={() => track('hire_me_click', { location: 'footer' })}
              >
                Contact
              </FooterLink>
              <FooterLink href="/recommend">Recommend me</FooterLink>
              {profile?.cv_url && (
                <FooterLink
                  href={apiUrl('/cv')}
                  external
                  onClick={() => track('cv_download', { location: 'footer' })}
                >
                  Download CV
                </FooterLink>
              )}
            </ul>
          </nav>
          {socials.length > 0 && (
            <ul aria-label="Social profiles" className="flex items-center gap-4">
              {socials.map((s) => (
                <li key={s.kind}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} (opens in a new tab)`}
                    className="inline-flex text-ink-3 transition-colors hover:text-accent"
                  >
                    <SocialIcon kind={s.kind} className="size-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 text-xs tracking-[0.12em] text-ink-3 uppercase sm:flex-row sm:justify-between">
          <p>© {year} Adeloye Oreoluwa Oluwatomiwa</p>
          <a
            href="/"
            className="inline-flex items-center gap-2 self-start no-underline hover:text-ink"
          >
            <LogoMark className="size-4" />
            SpeedLord
          </a>
        </div>
      </Container>
    </footer>
  )
}

function FooterLink({
  href,
  external = false,
  onClick,
  children,
}: {
  href: string
  external?: boolean
  onClick?: () => void
  children: ReactNode
}) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={onClick}
        className="text-xs font-medium tracking-[0.12em] text-ink-3 uppercase no-underline transition-colors hover:text-ink"
      >
        {children}
      </a>
    </li>
  )
}
