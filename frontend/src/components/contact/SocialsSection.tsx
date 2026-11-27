import { useProfile } from '@/api'
import { Section, Skeleton, SocialIcon } from '@/components/ui'
import { socialLinks } from '@/lib/socials'

import { ProtectedEmail } from './ProtectedEmail'

const ROW =
  'relative flex min-h-14 items-center gap-3.5 px-[18px] py-2.5 no-underline transition-colors hover:bg-black/[.024] dark:hover:bg-white/[.04]'
const DIVIDER =
  'before:absolute before:top-0 before:right-0 before:left-[60px] before:h-px before:bg-hair'

/** "Find me online" (#socials): reference .rows-group list of GitHub, LinkedIn and email. */
export function SocialsSection() {
  const { data: profile, isPending } = useProfile()
  const links = socialLinks(profile)

  return (
    <Section id="socials" offscreen title="Find me online">
      <div className="mx-auto max-w-[560px] overflow-hidden rounded-card bg-surface shadow-card">
        {isPending ? (
          <div role="status" aria-label="Loading links" className="flex flex-col gap-4 p-[18px]">
            <Skeleton shape="text" className="w-1/2 text-[15px]" />
            <Skeleton shape="text" className="w-2/3 text-[15px]" />
            <Skeleton shape="text" className="w-1/2 text-[15px]" />
          </div>
        ) : (
          <ul>
            {links.map((link, i) => (
              <li key={link.kind}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  className={`${ROW} ${i > 0 ? DIVIDER : ''} text-ink`}
                >
                  <RowIcon kind={link.kind} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="truncate text-[15px] font-medium">{link.label}</b>
                    <span className="truncate text-[13px] text-ink-3">{link.handle}</span>
                  </span>
                  <span aria-hidden="true" className="text-lg leading-none text-ink-4">
                    ›
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
            {profile && (
              <li className={`${ROW} ${links.length > 0 ? DIVIDER : ''}`}>
                <RowIcon kind="email" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <b className="text-[15px] font-medium text-ink">Email</b>
                  <ProtectedEmail email={profile.email} className="truncate text-[13px]" />
                </span>
              </li>
            )}
          </ul>
        )}
      </div>
    </Section>
  )
}

function RowIcon({ kind }: { kind: 'github' | 'linkedin' | 'email' }) {
  return (
    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-fill text-ink">
      <SocialIcon kind={kind} className="size-4" />
    </span>
  )
}
