import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { Experience } from '@/api'
import { Badge, Input, Textarea } from '@/components/ui'

import { Checkbox } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import {
  applyServerErrors,
  formatDateRangeSafe,
  fromMonth,
  lines,
  monthField,
  toMonth,
} from '../forms'

const schema = z
  .object({
    role: z.string().trim().min(1, 'Enter the role.').max(160, 'Keep it under 160 characters.'),
    company: z
      .string()
      .trim()
      .min(1, 'Enter the company.')
      .max(160, 'Keep it under 160 characters.'),
    start_date: monthField.refine(Boolean, 'Pick the start month.'),
    end_date: monthField,
    bullets: z
      .string()
      .refine(
        (t) => lines(t).every((l) => l.length <= 400),
        'Each bullet must be under 400 characters.',
      ),
    is_tech: z.boolean(),
    visible: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.end_date && d.end_date < d.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'End must be after the start.' })
    }
  })
type Values = z.infer<typeof schema>
const FIELDS = ['role', 'company', 'start_date', 'end_date', 'bullets'] as const

function ExperienceEditor({ item, save, cancel }: EditorProps<Experience>) {
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: item?.role ?? '',
      company: item?.company ?? '',
      start_date: toMonth(item?.start_date),
      end_date: toMonth(item?.end_date),
      bullets: item?.bullets.join('\n') ?? '',
      is_tech: item?.is_tech ?? true,
      visible: item?.visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save({
        ...v,
        start_date: fromMonth(v.start_date),
        end_date: fromMonth(v.end_date),
        bullets: lines(v.bullets),
      })
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Role" error={errors.role?.message} {...register('role')} />
        <Input label="Company" error={errors.company?.message} {...register('company')} />
        <Input
          label="Start"
          type="month"
          error={errors.start_date?.message}
          {...register('start_date')}
        />
        <Input
          label="End"
          type="month"
          aside="Empty = present"
          error={errors.end_date?.message}
          {...register('end_date')}
        />
      </div>
      <Textarea
        label="Bullets"
        hint="One per line. Lead with results and numbers."
        className="[&_textarea]:min-h-[160px]"
        error={errors.bullets?.message}
        {...register('bullets')}
      />
      <Checkbox
        label="Tech role"
        hint="Shown in full with the accent dot. Other roles show 2 bullets and “Show more”."
        {...register('is_tech')}
      />
      <Checkbox label="Visible on the site" {...register('visible')} />
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

export function ExperiencePage() {
  return (
    <ResourcePage
      resource="experience"
      title="Experience"
      singular="role"
      description="The public timeline is sorted by date (newest first); drag order only breaks ties."
      rowLabel={(e) => `${e.role}, ${e.company}`}
      columns={[
        {
          header: 'Role',
          cell: (e) => (
            <>
              <span className="block font-medium text-ink">{e.role}</span>
              <span className="block text-[13px] text-ink-3">{e.company}</span>
            </>
          ),
        },
        {
          header: 'Dates',
          className: 'whitespace-nowrap',
          cell: (e) => formatDateRangeSafe(e.start_date, e.end_date),
        },
        {
          header: 'Type',
          className: 'w-24',
          cell: (e) => (
            <Badge tone={e.is_tech ? 'accent' : 'neutral'}>{e.is_tech ? 'Tech' : 'Other'}</Badge>
          ),
        },
      ]}
      Editor={ExperienceEditor}
    />
  )
}
