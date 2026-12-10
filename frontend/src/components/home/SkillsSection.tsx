import { useSkills } from '@/api'
import { ErrorNotice, Reveal, Section, Skeleton, TechIcon } from '@/components/ui'
import { findTechIcon } from '@/lib/techIcons'

/** Skills (#skills): one chip list per category, in the admin's order. */
export function SkillsSection() {
  const { data: groups, isPending, isError, refetch, isRefetching } = useSkills()

  return (
    <Section id="skills" offscreen eyebrow="Stack" title="Skills">
      {isPending ? (
        <SkillsSkeleton />
      ) : isError ? (
        <ErrorNotice what="the skills" onRetry={() => void refetch()} retrying={isRefetching} />
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
          {groups.map((group, i) => (
            <Reveal key={group.category} delay={Math.min(i, 5) * 0.05}>
              <h3 className="mb-3 text-xs font-medium tracking-[0.12em] text-ink-3 uppercase">
                {group.category}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {group.skills.map((skill) => {
                  // Only show a logo when Simple Icons has one (soft skills have none).
                  const icon = skill.icon_slug ?? skill.name
                  return (
                    <li
                      key={skill.id}
                      className="inline-flex h-[34px] items-center gap-2 rounded-nav bg-surface px-3 text-[13px] font-medium text-ink-2 shadow-card"
                    >
                      {findTechIcon(icon) && (
                        <TechIcon name={icon} className="size-4 text-accent-ink" />
                      )}
                      {skill.name}
                    </li>
                  )
                })}
              </ul>
            </Reveal>
          ))}
        </div>
      )}
    </Section>
  )
}

function SkillsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading skills"
      className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2"
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i}>
          <Skeleton shape="text" className="mb-3 w-24 text-[13px]" />
          <div className="flex flex-wrap gap-2">
            {['w-16', 'w-24', 'w-20'].map((w) => (
              <Skeleton key={w} className={`h-[34px] rounded-nav ${w}`} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
