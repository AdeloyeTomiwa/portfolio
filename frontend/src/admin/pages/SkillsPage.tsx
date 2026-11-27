import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import type { Skill } from '@/api'
import { Input, TechIcon } from '@/components/ui'
import { findTechIcon } from '@/lib/techIcons'

import { useResourceList } from '../api'
import { Checkbox } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import { applyServerErrors } from '../forms'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the skill.').max(80, 'Keep it under 80 characters.'),
  category: z
    .string()
    .trim()
    .min(1, 'Enter or pick a category.')
    .max(80, 'Keep it under 80 characters.'),
  icon_slug: z.string().trim().max(80),
  visible: z.boolean(),
})
type Values = z.infer<typeof schema>
const FIELDS = ['name', 'category', 'icon_slug'] as const

function SkillEditor({ item, save, cancel }: EditorProps<Skill>) {
  const toast = useToast()
  const listId = useId()
  const { data: all } = useResourceList('skills')
  const categories = [...new Set((all ?? []).map((s) => s.category))]
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      category: item?.category ?? '',
      icon_slug: item?.icon_slug ?? '',
      visible: item?.visible ?? true,
    },
  })
  const [name, slug] = useWatch({ control, name: ['name', 'icon_slug'] })
  const iconKey = slug || name
  const known = findTechIcon(iconKey)

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save({ ...v, icon_slug: v.icon_slug || null })
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <Input
        label="Skill"
        placeholder="FastAPI"
        error={errors.name?.message}
        {...register('name')}
      />
      <Input
        label="Category"
        list={listId}
        placeholder="Backend"
        hint="Skills are grouped by this on the site. Pick an existing one to keep groups tidy."
        error={errors.category?.message}
        {...register('category')}
      />
      <datalist id={listId}>
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <Input
        label="Icon"
        aside="Optional"
        placeholder="fastapi"
        hint={
          known ? (
            <span className="inline-flex items-center gap-1.5">
              <TechIcon name={iconKey} className="size-4" /> {known.title} logo will show.
            </span>
          ) : (
            'A Simple Icons slug (simpleicons.org). Leave empty to use the skill name, or no logo.'
          )
        }
        error={errors.icon_slug?.message}
        {...register('icon_slug')}
      />
      <Checkbox label="Visible on the site" {...register('visible')} />
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

export function SkillsPage() {
  return (
    <ResourcePage
      resource="skills"
      title="Skills"
      singular="skill"
      description="Drag to reorder. Categories appear on the site in the order of their first skill."
      rowLabel={(s) => s.name}
      columns={[
        {
          header: 'Skill',
          cell: (s) => (
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              {findTechIcon(s.icon_slug ?? s.name) && (
                <TechIcon name={s.icon_slug ?? s.name} className="size-4" />
              )}
              {s.name}
            </span>
          ),
        },
        { header: 'Category', cell: (s) => s.category },
      ]}
      Editor={SkillEditor}
    />
  )
}
