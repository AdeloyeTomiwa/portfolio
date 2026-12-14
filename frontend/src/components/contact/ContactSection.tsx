import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import { useProfile } from '@/api'
import { Section, Skeleton } from '@/components/ui'
import { isPrerendering } from '@/lib/site'

import { ProtectedEmail } from './ProtectedEmail'

// The form brings React Hook Form + Zod (~37 KB gzipped) and sits at the bottom of the page,
// so it is only rendered (and its chunk fetched) once the section comes within ~800px of the
// viewport, or something inside it gets focus. Pre-rendered HTML shows the placeholder.
const loadForm = () => import('./ContactForm')
const ContactForm = lazy(loadForm)

/** "Let's work together" (#contact): intro, protected email and the form in a card. */
export function ContactSection() {
  const { data: profile } = useProfile()
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || isPrerendering()) return
    if (typeof IntersectionObserver === 'undefined') {
      void loadForm().then(() => setNear(true))
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '800px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Section
      id="contact"
      offscreen
      eyebrow="Contact"
      title="Let's work together"
      description="Hiring for a backend or full stack role, or need a web app built? Send me a message."
    >
      <div ref={ref} onFocusCapture={() => setNear(true)}>
        {profile && (
          <p className="mb-5 text-[15px] text-ink-3">
            Prefer email? Write to <ProtectedEmail email={profile.email} />
          </p>
        )}
        <p className="-mt-2 mb-5 text-[15px] text-ink-3">
          Worked with me before?{' '}
          <a
            href="/recommend"
            className="text-accent-ink underline underline-offset-4 hover:decoration-2"
          >
            Recommend my work
          </a>
        </p>
        <div className="rounded-card bg-surface p-4 shadow-card sm:p-6">
          {near ? (
            <Suspense fallback={<FormSkeleton />}>
              <ContactForm />
            </Suspense>
          ) : (
            <FormSkeleton />
          )}
        </div>
      </div>
    </Section>
  )
}

function FormSkeleton() {
  return (
    // data-deferred: loads on approach by design; the pre-renderer does not wait for it.
    <div
      role="status"
      aria-label="Loading contact form"
      data-deferred
      className="flex flex-col gap-4"
    >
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
