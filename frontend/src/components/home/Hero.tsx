import { useProfile } from '@/api'
import { Button, ErrorNotice, Skeleton, SocialIcon } from '@/components/ui'
import { track } from '@/lib/analytics'
import { responsiveImage } from '@/lib/images'
import { prettyUrl, socialLinks } from '@/lib/socials'

// Shown until a photo is uploaded in the admin (Profile.photo_url).
const PLACEHOLDER_PHOTO = '/me.jpg'

/**
 * Hero (STYLE.md §3): "Hi, I'm <name>" with the greeting muted, the headline as the lead,
 * inline GitHub / LinkedIn links and a round photo in a purple-to-yellow ring.
 */
export function Hero() {
  const { data: profile, isPending, isError, refetch, isRefetching } = useProfile()
  const socials = socialLinks(profile)

  return (
    <section aria-labelledby="hero-title" className="container-hero pt-10 pb-12 lg:pt-20 lg:pb-16">
      <div className="flex flex-col-reverse gap-8 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="min-w-0 flex-1">
          {isPending ? (
            <HeroTextSkeleton />
          ) : isError ? (
            <>
              <h1 id="hero-title" className="sr-only">
                Portfolio
              </h1>
              <ErrorNotice
                what="the profile"
                onRetry={() => void refetch()}
                retrying={isRefetching}
              />
            </>
          ) : (
            <>
              <p className="mb-4 inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-accent-ink uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                {profile.title}
              </p>
              <h1
                id="hero-title"
                className="text-[32px] leading-[1.1] font-normal tracking-[-0.03em] text-balance sm:text-[38px] lg:text-[44px]"
              >
                <span className="text-ink-3">Hi, I&apos;m</span> {profile.name}
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-3 lg:text-[17px]">
                {profile.headline} Based in {profile.location}, open to remote and on-site roles.
              </p>
              {socials.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  {socials.map((s) => (
                    <li key={s.kind}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-ink-2 no-underline transition-colors hover:text-accent-ink"
                      >
                        <SocialIcon kind={s.kind} className="size-4" />
                        {prettyUrl(s.href)}
                        <span className="sr-only"> ({s.label}, opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button href="#projects" size="lg">
              See my work
            </Button>
            <Button
              href="#contact"
              size="lg"
              onClick={() => track('hire_me_click', { location: 'hero' })}
              variant="secondary"
            >
              Hire me
            </Button>
          </div>
        </div>

        <div className="relative shrink-0 self-start sm:self-center">
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full bg-[radial-gradient(closest-side,var(--glow-purple),transparent)] blur-xl"
          />
          <div className="relative size-[120px] rounded-full bg-[conic-gradient(from_200deg,var(--accent),var(--accent-ink),var(--accent))] p-[3px] sm:size-40 lg:size-44">
            <div className="size-full overflow-hidden rounded-full bg-surface-solid">
              {isPending ? (
                <Skeleton shape="circle" className="size-full" />
              ) : (
                <img
                  {...responsiveImage(profile?.photo_url || PLACEHOLDER_PHOTO, [320, 640])}
                  sizes="(min-width: 1001px) 176px, (min-width: 601px) 160px, 120px"
                  alt={profile ? `Portrait of ${profile.name}` : ''}
                  width={320}
                  height={320}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover object-top"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function HeroTextSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="flex flex-col items-start gap-3">
      <Skeleton shape="text" className="w-48 text-xs" />
      <Skeleton shape="text" className="w-full max-w-[460px] text-[32px] lg:text-[44px]" />
      <Skeleton shape="text" className="w-3/4 max-w-[360px] text-[32px] lg:text-[44px]" />
      <Skeleton shape="text" className="mt-2 w-full max-w-[420px] text-base" />
    </div>
  )
}
