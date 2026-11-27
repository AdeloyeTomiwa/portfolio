import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { Education } from '@/api'
import { Badge, Input, Select } from '@/components/ui'

import { Checkbox } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import { applyServerErrors, formatDateRangeSafe, fromMonth, monthField, toMonth } from '../forms'

const schema = z
  .object({
    qualification: z.string().trim().min(1, 'Enter the qualification.').max(200),
    institution: z.string().trim().min(1, 'Enter the institution.').max(200),
    kind: z.enum(['degree', 'certificate'], { error: 'Choose degree or certificate.' }),
    start_date: monthField,
    end_date: monthField,
    visible: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.start_date && d.end_date && d.end_date < d.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'End must be after the start.' })
    }
  })
type Values = z.infer<typeof schema>
const FIELDS = ['qualification', 'institution', 'kind', 'start_date', 'end_date'] as const

function EducationEditor({ item, save, cancel }: EditorProps<Education>) {
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      qualification: item?.qualification ?? '',
      institution: item?.institution ?? '',
      kind: item?.kind ?? 'certificate',
      start_date: toMonth(item?.start_date),
      end_date: toMonth(item?.end_date),
      visible: item?.visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save({ ...v, start_date: fromMonth(v.start_date), end_date: fromMonth(v.end_date) })
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <Input
        label="Qualification"
        placeholder="ISO 9001 QMS Implementation"
        error={errors.qualification?.message}
        {...register('qualification')}
      />
      <Input label="Institution" error={errors.institution?.message} {...register('institution')} />
      <div className="grid gap-x-4 sm:grid-cols-3">
        <Select
          label="Type"
          options={[
            { value: 'degree', label: 'Degree' },
            { value: 'certificate', label: 'Certificate' },
          ]}
          error={errors.kind?.message}
          {...register('kind')}
        />
        <Input
          label="Start"
          type="month"
          aside="Optional"
          error={errors.start_date?.message}
          {...register('start_date')}
        />
        <Input
          label="End / issued"
          type="month"
          aside="Optional"
          error={errors.end_date?.message}
          {...register('end_date')}
        />
      </div>
      <Checkbox label="Visible on the site" {...register('visible')} />
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

export function EducationPage() {
  return (
    <ResourcePage
      resource="education"
      title="Education"
      singular="qualification"
      rowLabel={(e) => e.qualification}
      columns={[
        {
          header: 'Qualification',
          cell: (e) => (
            <>
              <span className="block font-medium text-ink">{e.qualification}</span>
              <span className="block text-[13px] text-ink-3">{e.institution}</span>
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
          className: 'w-28',
          cell: (e) => (
            <Badge tone={e.kind === 'degree' ? 'accent' : 'neutral'}>
              {e.kind === 'degree' ? 'Degree' : 'Certificate'}
            </Badge>
          ),
        },
      ]}
      Editor={EducationEditor}
    />
  )
}
