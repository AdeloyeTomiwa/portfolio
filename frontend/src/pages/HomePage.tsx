import { Helmet } from 'react-helmet-async'

import { ContactSection } from '@/components/contact/ContactSection'
import { SocialsSection } from '@/components/contact/SocialsSection'
import { AboutSection } from '@/components/home/AboutSection'
import { EducationSection } from '@/components/home/EducationSection'
import { ExperienceSection } from '@/components/home/ExperienceSection'
import { Hero } from '@/components/home/Hero'
import { SkillsSection } from '@/components/home/SkillsSection'
import { TechStrip } from '@/components/home/TechStrip'
import { ProjectsSection } from '@/components/projects/ProjectsSection'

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

      <SocialsSection />
      <ContactSection />
    </>
  )
}
