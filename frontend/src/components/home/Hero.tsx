import { useProfile } from '@/api'
import { Button, ErrorNotice, Skeleton } from '@/components/ui'
import { track } from '@/lib/analytics'
import { responsiveImage } from '@/lib/images'

// Shown until a photo is uploaded in the admin (Profile.photo_url).
const PLACEHOLDER_PHOTO = '/me.jpg'

/** Hero (STYLE.md §3): text left, round photo right; stacked and centred below 1001px. */
export function Hero() {
  const { data: profile, isPending, isError, refetch, isRefetching } = useProfile()

  return (
    <section
      aria-labelledby="hero-title"
      className="container-hero grid grid-cols-1 items-center gap-6 pt-9 pb-8 text-center lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-10 lg:pt-[84px] lg:pb-14 lg:text-left xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-14"
    >
      <div className="min-w-0">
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
            <p className="mb-2.5 text-sm font-medium text-accent-ink">{profile.title}</p>
            <h1
              id="hero-title"
              className="mx-auto max-w-[20ch] text-[31px] leading-[1.08] tracking-[-0.02em] text-balance min-[381px]:text-[34px] lg:mx-0 lg:max-w-none lg:text-[54px]"
            >
              {profile.headline}
            </h1>
            <p className="mx-auto mt-3 max-w-[42ch] text-base text-balance text-ink-3 lg:mx-0 lg:mt-[18px] lg:text-lg">
              {profile.location} · Open to remote and on-site roles
            </p>
          </>
        )}

        <div className="mt-[22px] flex flex-wrap items-center justify-center gap-2.5 lg:mt-7 lg:grid lg:max-w-[440px] lg:grid-cols-2 lg:gap-3">
          <Button href="#projects" size="lg" fullWidth className="max-lg:w-auto">
            See my work
          </Button>
          <Button
            href="#contact"
            size="lg"
            onClick={() => track('hire_me_click', { location: 'hero' })}
            variant="secondary"
            fullWidth
            className="max-lg:w-auto"
          >
            Hire me
          </Button>
        </div>
      </div>

      <div className="flex justify-center max-lg:-order-1">
        <div className="size-[150px] overflow-hidden rounded-full bg-soft lg:size-[260px] xl:size-80">
          {isPending ? (
            <Skeleton shape="circle" className="size-full" />
          ) : (
            <img
              {...responsiveImage(profile?.photo_url || PLACEHOLDER_PHOTO, [320, 640])}
              sizes="(min-width: 1201px) 320px, (min-width: 1001px) 260px, 150px"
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
    </section>
  )
}

function HeroTextSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      className="flex flex-col items-center gap-3 lg:items-start"
    >
      <Skeleton shape="text" className="w-48 text-sm" />
      <Skeleton shape="text" className="w-full max-w-[520px] text-[34px] lg:text-[54px]" />
      <Skeleton shape="text" className="w-3/4 max-w-[400px] text-[34px] lg:text-[54px]" />
      <Skeleton shape="text" className="mt-2 w-64 text-lg" />
    </div>
  )
}
