import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { Stat } from '@/api'
import { Input } from '@/components/ui'

import { Checkbox } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import { applyServerErrors } from '../forms'

const schema = z.object({
  label: z.string().trim().min(1, 'Enter a label.').max(120, 'Keep it under 120 characters.'),
  value: z
    .string()
    .trim()
    .regex(/^\d{1,9}$/, 'Enter a whole number, 0 or more.')
    .transform(Number),
  suffix: z.string().trim().max(10, 'At most 10 characters, e.g. % or +.'),
  visible: z.boolean(),
})
type In = z.input<typeof schema>
type Out = z.output<typeof schema>
const FIELDS = ['label', 'value', 'suffix'] as const

function StatEditor({ item, save, cancel }: EditorProps<Stat>) {
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<In, unknown, Out>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: item?.label ?? '',
      value: item ? String(item.value) : '',
      suffix: item?.suffix ?? '',
      visible: item?.visible ?? true,
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save(v)
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <Input
        label="Label"
        placeholder="Faster response times"
        error={errors.label?.message}
        {...register('label')}
      />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="Number"
          inputMode="numeric"
          placeholder="30"
          error={errors.value?.message}
          {...register('value')}
        />
        <Input
          label="Suffix"
          aside="Optional"
          placeholder="%"
          error={errors.suffix?.message}
          {...register('suffix')}
        />
      </div>
      <Checkbox label="Visible on the site" {...register('visible')} />
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

export function StatsPage() {
  return (
    <ResourcePage
      resource="stats"
      title="Stats"
      singular="stat"
      rowLabel={(s) => s.label}
      columns={[
        {
          header: 'Value',
          className: 'w-24 font-semibold tabular-nums',
          cell: (s) => `${s.value}${s.suffix}`,
        },
        { header: 'Label', cell: (s) => s.label },
      ]}
      Editor={StatEditor}
    />
  )
}
