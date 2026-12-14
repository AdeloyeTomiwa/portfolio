import { useProfile } from '@/api'
import { ContactSection } from '@/components/contact/ContactSection'
import { SocialsSection } from '@/components/contact/SocialsSection'
import { AboutSection } from '@/components/home/AboutSection'
import { EducationSection } from '@/components/home/EducationSection'
import { ExperienceSection } from '@/components/home/ExperienceSection'
import { Hero } from '@/components/home/Hero'
import { SkillsSection } from '@/components/home/SkillsSection'
import { TestimonialsSection } from '@/components/home/TestimonialsSection'
import { TechStrip } from '@/components/home/TechStrip'
import { ProjectsSection } from '@/components/projects/ProjectsSection'
import { HydrationBoundary } from '@/components/HydrationBoundary'
import { Seo } from '@/components/Seo'
import { absoluteUrl, SITE_URL } from '@/lib/site'

const FALLBACK_TITLE = 'Oluwatomiwa Adeloye · Technical Lead & Full-Stack Software Engineer'
const FALLBACK_DESCRIPTION =
  'Technical Lead and full-stack software engineer in Lagos, Nigeria. I lead and ship secure fintech software for lending, payments and invoicing.'

export default function HomePage() {
  const { data: profile } = useProfile()
  const title = profile ? `${profile.name} · ${profile.title}` : FALLBACK_TITLE
  const description = profile
    ? `${profile.title} in ${profile.location}. ${profile.headline}`
    : FALLBACK_DESCRIPTION

  return (
    <>
      <Seo
        title={title}
        description={description}
        path="/"
        type="profile"
        jsonLd={profile ? personSchema(profile) : undefined}
      />

      <Hero />
      <TechStrip />
      <AboutSection />
      <HydrationBoundary>
        <ProjectsSection />
      </HydrationBoundary>
      <HydrationBoundary>
        <ExperienceSection />
      </HydrationBoundary>
      <HydrationBoundary>
        <TestimonialsSection />
      </HydrationBoundary>
      <HydrationBoundary>
        <SkillsSection />
      </HydrationBoundary>
      <HydrationBoundary>
        <EducationSection />
      </HydrationBoundary>

      <HydrationBoundary>
        <SocialsSection />
      </HydrationBoundary>
      <HydrationBoundary>
        <ContactSection />
      </HydrationBoundary>
    </>
  )
}

/** schema.org Person (PRD FR-12). The email is left out on purpose (anti-scraping). */
function personSchema(profile: NonNullable<ReturnType<typeof useProfile>['data']>) {
  const [city = profile.location, country] = profile.location.split(',').map((s) => s.trim())
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title,
    description: profile.headline,
    url: `${SITE_URL}/`,
    image: absoluteUrl(profile.photo_url || '/og-image.png'),
    sameAs: [profile.github_url, profile.linkedin_url].filter(Boolean),
    address: {
      '@type': 'PostalAddress',
      addressLocality: city,
      ...(country === 'Nigeria'
        ? { addressCountry: 'NG' }
        : country
          ? { addressCountry: country }
          : {}),
    },
  }
}
