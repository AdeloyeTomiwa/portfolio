import type { ReactNode } from 'react'

import { apiUrl, useProfile } from '@/api'
import { Container, Logo } from '@/components/ui'
import { track } from '@/lib/analytics'
import { socialLinks } from '@/lib/socials'

/** Footer (STYLE.md §3): logo + bio, "Work" and "Get in touch" columns, copyright line. */
export function SiteFooter() {
  const { data: profile } = useProfile()
  const socials = socialLinks(profile)
  const year = new Date().getFullYear()

  return (
    <footer className="bg-canvas pt-10 pb-7 shadow-[inset_0_1px_0_var(--hair)]">
      <Container>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-8">
          <div className="col-span-2 sm:col-span-1">
            <a href="/" aria-label="Oluwatomiwa Adeloye, home" className="inline-block">
              <Logo />
            </a>
            {profile && <p className="mt-3 max-w-[40ch] text-sm text-ink-3">{profile.headline}</p>}
          </div>

          <FooterColumn title="Work">
            <FooterLink href="/#projects">Projects</FooterLink>
            <FooterLink href="/#experience">Experience</FooterLink>
            <FooterLink href="/#skills">Skills</FooterLink>
            {profile?.cv_url && (
              <FooterLink
                href={apiUrl('/cv')}
                external
                onClick={() => track('cv_download', { location: 'footer' })}
              >
                Download CV
              </FooterLink>
            )}
          </FooterColumn>

          <FooterColumn title="Get in touch">
            <FooterLink href="/#contact">Contact</FooterLink>
            <FooterLink
              href="/#contact"
              onClick={() => track('hire_me_click', { location: 'footer' })}
            >
              Hire me
            </FooterLink>
            {socials.map((s) => (
              <FooterLink key={s.kind} href={s.href} external>
                {s.label}
              </FooterLink>
            ))}
          </FooterColumn>
        </div>

        <p className="mt-8 border-t border-hair pt-5 text-[12.5px] text-ink-3">
          © {year} Adeloye Oreoluwa Oluwatomiwa
        </p>
      </Container>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-1 text-[13px] font-semibold tracking-normal text-ink">{title}</h2>
      <ul className="flex flex-col gap-2">{children}</ul>
    </nav>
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
        className="text-sm text-ink-3 no-underline transition-colors hover:text-accent-ink"
      >
        {children}
      </a>
    </li>
  )
}
