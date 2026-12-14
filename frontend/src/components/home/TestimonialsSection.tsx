import { type Testimonial, useTestimonials } from '@/api'
import { Reveal, Section } from '@/components/ui'
import { formatMonthYear } from '@/lib/dates'
import { responsiveImage } from '@/lib/images'

/**
 * Testimonials (#testimonials): recommendations from real colleagues and clients, one per row,
 * each with the person's photo and a link to their public profile so visitors can check them.
 * Renders nothing until at least one visible testimonial exists (no empty or loading state).
 */
export function TestimonialsSection() {
  const { data: items } = useTestimonials()
  if (!items?.length) return null

  return (
    <Section
      id="testimonials"
      offscreen
      eyebrow="Testimonials"
      title="What people I've worked with say"
    >
      <ul className="flex flex-col gap-3">
        {items.map((item, i) => (
          <Reveal as="li" key={item.id} delay={Math.min(i, 3) * 0.05}>
            <TestimonialCard item={item} />
          </Reveal>
        ))}
      </ul>
      <p className="mt-5 text-[15px] text-ink-3">
        Worked with me?{' '}
        <a
          href="/recommend"
          className="text-accent-ink underline underline-offset-4 hover:decoration-2"
        >
          Add your recommendation
        </a>
      </p>
    </Section>
  )
}

function TestimonialCard({ item }: { item: Testimonial }) {
  const position = [item.role, item.company].filter(Boolean).join(', ')
  const linkedIn = item.profile_url?.includes('linkedin.com') ?? false

  return (
    <figure className="rounded-card bg-surface p-5 shadow-card sm:p-6">
      <figcaption className="flex items-center gap-3.5">
        <Avatar item={item} />
        <div className="min-w-0">
          <h3 className="text-[15px] leading-[1.35] font-medium tracking-normal text-ink">
            {item.name}
          </h3>
          <p className="text-sm text-ink-2">{position}</p>
          {item.relationship && <p className="text-[13px] text-ink-3">{item.relationship}</p>}
        </div>
      </figcaption>

      <blockquote className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-ink-2">
        {item.quote}
      </blockquote>

      {(item.profile_url || item.given_on) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-hair pt-3.5">
          {item.profile_url ? (
            <a
              href={item.profile_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-medium tracking-[0.12em] text-accent-ink uppercase hover:underline"
            >
              {linkedIn ? 'View on LinkedIn' : 'View profile'}
              <span className="sr-only">: {item.name} (opens in a new tab)</span>
              <span aria-hidden="true"> ↗</span>
            </a>
          ) : (
            <span />
          )}
          {item.given_on && (
            <span className="text-[13px] text-ink-3 tabular-nums">
              {formatMonthYear(item.given_on)}
            </span>
          )}
        </div>
      )}
    </figure>
  )
}

/** Their photo, or their initials if none was uploaded. Decorative: the name sits beside it. */
function Avatar({ item }: { item: Testimonial }) {
  if (item.photo_url) {
    const img = responsiveImage(item.photo_url, [96, 144])
    return (
      <img
        src={img.src}
        srcSet={img.srcSet}
        sizes="48px"
        alt=""
        width={48}
        height={48}
        loading="lazy"
        decoding="async"
        className="size-12 shrink-0 rounded-full bg-soft object-cover"
      />
    )
  }
  const initials = item.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-medium text-accent-ink"
    >
      {initials}
    </span>
  )
}
