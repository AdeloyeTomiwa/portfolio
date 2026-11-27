import { lazy, Suspense, useEffect } from 'react'

import { useProfile } from '@/api'
import { Section, Skeleton } from '@/components/ui'

import { ProtectedEmail } from './ProtectedEmail'

// The form brings React Hook Form + Zod (~40 KB gzipped). It sits at the bottom of the page, so
// it loads in its own chunk, fetched as soon as the browser is idle after first paint.
const loadForm = () => import('./ContactForm')
const ContactForm = lazy(loadForm)

/** "Let's work together" (#contact): intro, protected email and the form in a card. */
export function ContactSection() {
  const { data: profile } = useProfile()

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500))
    idle(() => void loadForm())
  }, [])

  return (
    <Section
      id="contact"
      tone="soft"
      title="Let's work together"
      description="Hiring for a backend or full stack role, or need a web app built? Send me a message."
    >
      <div className="mx-auto max-w-[640px]">
        {profile?.email && (
          <p className="mb-5 text-center text-[15px] text-ink-3">
            Prefer email? Write to <ProtectedEmail email={profile.email} />
          </p>
        )}
        <div className="rounded-card bg-surface p-4 shadow-card sm:p-6">
          <Suspense fallback={<FormSkeleton />}>
            <ContactForm />
          </Suspense>
        </div>
      </div>
    </Section>
  )
}

function FormSkeleton() {
  return (
    <div role="status" aria-label="Loading contact form" className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[62px]" />
        ))}
      </div>
      <Skeleton className="h-[200px]" />
      <Skeleton className="h-11 rounded-full" />
    </div>
  )
}
