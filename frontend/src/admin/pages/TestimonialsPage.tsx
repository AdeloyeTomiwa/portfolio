import { zodResolver } from '@hookform/resolvers/zod'
import { type ChangeEvent, useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { Badge, Button, Input, Textarea } from '@/components/ui'

import { type AdminTestimonial, useUpload } from '../api'
import { Checkbox } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import { applyServerErrors, fromMonth, monthField, optionalUrl, toMonth } from '../forms'
import { checkFile, IMAGE_TYPES, uploadErrorText } from '../uploadRules'

const QUOTE_MAX = 1200

const schema = z.object({
  name: z.string().trim().min(1, 'Enter their full name.').max(120),
  role: z.string().trim().min(1, 'Enter their job title.').max(160),
  company: z.string().trim().max(160),
  relationship: z.string().trim().max(160),
  quote: z.string().trim().min(1, 'Paste what they wrote.').max(QUOTE_MAX),
  photo_url: optionalUrl,
  profile_url: optionalUrl,
  given_on: monthField,
  visible: z.boolean(),
})
type Values = z.infer<typeof schema>
const FIELDS = [
  'name',
  'role',
  'company',
  'relationship',
  'quote',
  'photo_url',
  'profile_url',
  'given_on',
] as const

const orNull = (v: string): string | null => (v === '' ? null : v)

function TestimonialEditor({ item, save, cancel }: EditorProps<AdminTestimonial>) {
  const toast = useToast()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      role: item?.role ?? '',
      company: item?.company ?? '',
      relationship: item?.relationship ?? '',
      quote: item?.quote ?? '',
      photo_url: item?.photo_url ?? '',
      profile_url: item?.profile_url ?? '',
      given_on: toMonth(item?.given_on),
      visible: item?.visible ?? true,
    },
  })

  const name = useWatch({ control, name: 'name' })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save({
        ...v,
        company: orNull(v.company),
        relationship: orNull(v.relationship),
        photo_url: orNull(v.photo_url),
        profile_url: orNull(v.profile_url),
        given_on: fromMonth(v.given_on),
      })
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      {item?.submitted && (
        <p className="mb-4 rounded-field bg-fill px-3 py-2 text-[13px] text-ink-2">
          Sent through the &ldquo;Recommend my work&rdquo; form
          {item.email ? (
            <>
              {' '}
              by{' '}
              <a href={`mailto:${item.email}`} className="text-accent-ink underline">
                {item.email}
              </a>
            </>
          ) : null}
          . Check it, then tick &ldquo;Visible on the site&rdquo; to publish it.
        </p>
      )}
      <p className="mb-4 rounded-field bg-accent-soft px-3 py-2 text-[13px] text-ink-2">
        Only add real recommendations, with the person&apos;s permission. Their LinkedIn link lets
        visitors check who they are.
      </p>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="Name"
          placeholder="Full name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Job title"
          placeholder="Engineering Manager"
          error={errors.role?.message}
          {...register('role')}
        />
        <Input
          label="Company"
          aside="Optional"
          error={errors.company?.message}
          {...register('company')}
        />
        <Input
          label="How you worked together"
          aside="Optional"
          placeholder="Managed me at Crestbeam"
          error={errors.relationship?.message}
          {...register('relationship')}
        />
      </div>
      <Textarea
        label="Testimonial"
        hint="Their words, exactly as they wrote them."
        maxLength={QUOTE_MAX}
        showCount
        className="[&_textarea]:min-h-[140px]"
        error={errors.quote?.message}
        {...register('quote')}
      />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="LinkedIn or profile link"
          aside="Recommended"
          type="url"
          placeholder="https://www.linkedin.com/in/…"
          error={errors.profile_url?.message}
          {...register('profile_url')}
        />
        <Input
          label="Date given"
          type="month"
          aside="Optional"
          error={errors.given_on?.message}
          {...register('given_on')}
        />
      </div>
      <Controller
        control={control}
        name="photo_url"
        render={({ field }) => (
          <PhotoField value={field.value} onChange={field.onChange} name={name} />
        )}
      />
      {errors.photo_url?.message && (
        <p className="-mt-2 mb-4 text-[13px] text-danger-ink">{errors.photo_url.message}</p>
      )}
      <Checkbox label="Visible on the site" {...register('visible')} />
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

/** Their real photo (e.g. saved from their LinkedIn with permission), uploaded like other images. */
function PhotoField({
  value,
  onChange,
  name,
}: {
  value: string
  onChange: (url: string) => void
  name: string
}) {
  const id = useId()
  const upload = useUpload()
  const toast = useToast()

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const problem = checkFile(file, IMAGE_TYPES)
    if (problem) return toast('error', problem)
    try {
      const res = await upload.mutateAsync({ file })
      onChange(res.url)
    } catch (err) {
      toast('error', uploadErrorText(err, file.name))
    }
  }

  return (
    <div className="mb-4">
      <span className="mb-1.5 block text-[13px] text-ink-2">Photo</span>
      <div className="flex items-center gap-4">
        {value ? (
          <img
            src={value}
            alt={name ? `Photo of ${name}` : 'Photo'}
            width={56}
            height={56}
            className="size-14 rounded-full bg-soft object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-full bg-fill text-sm text-ink-3"
          >
            ?
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <input id={id} type="file" accept={IMAGE_TYPES} className="sr-only" onChange={onFile} />
          <Button
            variant="secondary"
            size="sm"
            loading={upload.isPending}
            onClick={() => document.getElementById(id)?.click()}
          >
            {upload.isPending ? 'Uploading…' : value ? 'Replace photo' : 'Upload photo'}
          </Button>
          {value && (
            <Button variant="ghost" size="sm" arrow={false} onClick={() => onChange('')}>
              Remove
            </Button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-xs text-ink-3">Square, JPG, PNG, WebP or AVIF, max 5 MB.</p>
    </div>
  )
}

export function TestimonialsPage() {
  return (
    <ResourcePage
      resource="testimonials"
      title="Testimonials"
      singular="testimonial"
      description="People can send these through /recommend. New ones arrive hidden: open one, check it, then make it visible. The section appears on the site once one is visible."
      rowLabel={(t) => t.name}
      columns={[
        {
          header: 'Person',
          cell: (t) => (
            <span className="flex items-center gap-3">
              {t.photo_url ? (
                <img
                  src={t.photo_url}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 shrink-0 rounded-full bg-soft object-cover"
                />
              ) : (
                <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-fill" />
              )}
              <span>
                <span className="block font-medium text-ink">{t.name}</span>
                <span className="block text-[13px] text-ink-3">
                  {[t.role, t.company].filter(Boolean).join(', ')}
                </span>
              </span>
            </span>
          ),
        },
        {
          header: 'Source',
          className: 'w-36',
          cell: (t) =>
            t.submitted ? (
              <Badge tone={t.visible ? 'neutral' : 'accent'}>
                {t.visible ? 'From form' : 'New, to review'}
              </Badge>
            ) : (
              <span className="text-ink-3">Added by you</span>
            ),
        },
      ]}
      Editor={TestimonialEditor}
      editorSize="wide"
    />
  )
}
