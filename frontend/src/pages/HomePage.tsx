import { Helmet } from 'react-helmet-async'

import { AboutSection } from '@/components/home/AboutSection'
import { Hero } from '@/components/home/Hero'
import { TechStrip } from '@/components/home/TechStrip'
import { ProjectsSection } from '@/components/projects/ProjectsSection'
import { Section, SkeletonCard } from '@/components/ui'

export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Oluwatomiwa Adeloye · Full Stack Software Engineer</title>
      </Helmet>

      <Hero />
      <TechStrip />
      <AboutSection />
      <ProjectsSection />

      {/* TEMPORARY: placeholders so nav links and the active-section highlight can be tested.
          Each one is replaced by its real section in the next prompts. */}
      <PlaceholderSection id="experience" title="Experience" tone="soft" />
      <PlaceholderSection id="skills" title="Skills" tone="canvas" />
      <PlaceholderSection id="contact" title="Let's work together" tone="soft" />
    </>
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
