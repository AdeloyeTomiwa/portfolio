import { TechIcon } from './TechIcon'

interface TagProps {
  /** Shown text, e.g. "FastAPI". */
  label: string
  /** Simple Icons slug; defaults to looking up the label. Pass null for no icon. */
  icon?: string | null
}

/** Stack tag used on project cards: small logo + name (reference .card-tag). */
export function Tag({ label, icon }: TagProps) {
  return (
    <li className="inline-flex items-center gap-[5px] text-xs font-medium whitespace-nowrap text-ink-2 sm:text-[12.5px]">
      {icon !== null && (
        <TechIcon name={icon ?? label} className="size-[13px] text-accent-ink sm:size-3.5" />
      )}
      {label}
    </li>
  )
}
