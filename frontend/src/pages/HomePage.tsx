import { Helmet } from 'react-helmet-async'

import { AboutSection } from '@/components/home/AboutSection'
import { EducationSection } from '@/components/home/EducationSection'
import { ExperienceSection } from '@/components/home/ExperienceSection'
import { Hero } from '@/components/home/Hero'
import { SkillsSection } from '@/components/home/SkillsSection'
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
      <ExperienceSection />
      <SkillsSection />
      <EducationSection />

      {/* TEMPORARY: replaced by the real contact section in the next prompt. */}
      <Section id="contact" title="Let's work together" description="Coming in the next step.">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </Section>
    </>
  )
}
