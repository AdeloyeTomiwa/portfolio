import { Helmet } from 'react-helmet-async'

import { Hero } from '@/components/home/Hero'
import { StatsBand } from '@/components/home/StatsBand'
import { TechStrip } from '@/components/home/TechStrip'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Section, SkeletonCard } from '@/components/ui'

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Helmet>
        <title>Oluwatomiwa Adeloye · Full Stack Software Engineer</title>
      </Helmet>

      <SiteHeader />

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero />
        <TechStrip />
        <StatsBand />

        {/* TEMPORARY: placeholders so nav links, smooth scroll and the active-section highlight
            can be tested. Each one is replaced by its real section in the next prompts. */}
        <PlaceholderSection id="projects" title="Things I have built" tone="canvas" />
        <PlaceholderSection id="experience" title="Experience" tone="soft" />
        <PlaceholderSection id="skills" title="Skills" tone="canvas" />
        <PlaceholderSection id="contact" title="Let's work together" tone="soft" />
      </main>
    </div>
  )
}

function PlaceholderSection({
  id,
  title,
  tone,
}: {
  id: string
  title: string
  tone: 'canvas' | 'soft'
}) {
  return (
    <Section id={id} title={title} tone={tone} description="Coming in the next step.">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </Section>
  )
}
