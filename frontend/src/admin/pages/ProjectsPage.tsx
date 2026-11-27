import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import type { Project } from '@/api'
import { Badge, Input, Tag, Textarea } from '@/components/ui'

import { Checkbox, TagInput } from '../components/controls'
import { FormActions } from '../components/FormActions'
import { ImageUploader } from '../components/ImageUploader'
import { MarkdownEditor } from '../components/MarkdownEditor'
import { type EditorProps, ResourcePage } from '../components/ResourcePage'
import { useToast } from '../components/toastContext'
import {
  applyServerErrors,
  formatDateRangeSafe,
  fromMonth,
  lines,
  monthField,
  optionalUrl,
  slugify,
  toMonth,
} from '../forms'

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const schema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title.').max(160),
    slug: z
      .string()
      .trim()
      .regex(SLUG, 'Lowercase letters, numbers and dashes, e.g. ek-hub-speakers.')
      .max(120),
    summary: z
      .string()
      .trim()
      .min(1, 'Write a one-line summary.')
      .max(300, 'Keep the summary under 300 characters.'),
    role: z.string().trim().max(160),
    tech_stack: z.array(z.string().max(60)),
    live_url: optionalUrl,
    repo_url: optionalUrl,
    images: z.array(z.string()),
    metrics: z
      .string()
      .refine(
        (t) => lines(t).every((l) => l.length <= 200),
        'Each result must be under 200 characters.',
      ),
    body: z.string(),
    start_date: monthField,
    end_date: monthField,
    featured: z.boolean(),
    visible: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.start_date && d.end_date && d.end_date < d.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'End must be after the start.' })
    }
  })
type Values = z.infer<typeof schema>
const FIELDS = [
  'title',
  'slug',
  'summary',
  'role',
  'tech_stack',
  'live_url',
  'repo_url',
  'images',
  'metrics',
  'body',
  'start_date',
  'end_date',
] as const

function ProjectEditor({ item, save, cancel }: EditorProps<Project>) {
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    getFieldState,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: item?.title ?? '',
      slug: item?.slug ?? '',
      summary: item?.summary ?? '',
      role: item?.role ?? '',
      tech_stack: item?.tech_stack ?? [],
      live_url: item?.live_url ?? '',
      repo_url: item?.repo_url ?? '',
      images: item?.images ?? [],
      metrics: item?.metrics.join('\n') ?? '',
      body: item?.body ?? '',
      start_date: toMonth(item?.start_date),
      end_date: toMonth(item?.end_date),
      featured: item?.featured ?? false,
      visible: item?.visible ?? true,
    },
  })
  const summary = useWatch({ control, name: 'summary' }) ?? ''
  const slug = useWatch({ control, name: 'slug' })

  const titleField = register('title', {
    // New projects: keep the slug in step with the title until the slug is edited by hand.
    onChange: (e: { target: { value: string } }) => {
      if (!item && !getFieldState('slug').isDirty) setValue('slug', slugify(e.target.value))
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save({
        ...v,
        role: v.role || null,
        live_url: v.live_url || null,
        repo_url: v.repo_url || null,
        metrics: lines(v.metrics),
        start_date: fromMonth(v.start_date),
        end_date: fromMonth(v.end_date),
      })
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Title" error={errors.title?.message} {...titleField} />
        <Input
          label="URL slug"
          hint={`Page address: /projects/${slug || '…'}`}
          error={errors.slug?.message}
          {...register('slug')}
        />
      </div>
      <Textarea
        label="Summary"
        aside={`${summary.length}/300`}
        hint="One or two lines for the project card."
        className="[&_textarea]:min-h-[72px]"
        maxLength={300}
        error={errors.summary?.message}
        {...register('summary')}
      />
      <div className="grid gap-x-4 sm:grid-cols-3">
        <Input
          label="My role"
          aside="Optional"
          error={errors.role?.message}
          {...register('role')}
        />
        <Input
          label="Start"
          type="month"
          aside="Optional"
          error={errors.start_date?.message}
          {...register('start_date')}
        />
        <Input
          label="End"
          type="month"
          aside="Empty = ongoing"
          error={errors.end_date?.message}
          {...register('end_date')}
        />
      </div>
      <Controller
        control={control}
        name="tech_stack"
        render={({ field, fieldState }) => (
          <TagInput
            label="Stack"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            placeholder="Python, FastAPI, React…"
          />
        )}
      />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="Live site"
          aside="Optional"
          placeholder="https://"
          error={errors.live_url?.message}
          {...register('live_url')}
        />
        <Input
          label="Code"
          aside="Optional"
          placeholder="https://github.com/…"
          error={errors.repo_url?.message}
          {...register('repo_url')}
        />
      </div>
      <Controller
        control={control}
        name="images"
        render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} />}
      />
      <Textarea
        label="Key results"
        aside="Optional"
        hint="One per line, e.g. “25% increase in customer engagement”. Only real, measured numbers."
        className="[&_textarea]:min-h-[80px]"
        error={errors.metrics?.message}
        {...register('metrics')}
      />
      <Controller
        control={control}
        name="body"
        render={({ field }) => (
          <MarkdownEditor label="Case study" value={field.value} onChange={field.onChange} />
        )}
      />
      <div className="flex flex-wrap gap-x-8">
        <Checkbox label="Featured" hint="Shown first, with a badge." {...register('featured')} />
        <Checkbox label="Visible on the site" {...register('visible')} />
      </div>
      <FormActions saving={isSubmitting} onCancel={cancel} />
    </form>
  )
}

export function ProjectsPage() {
  return (
    <ResourcePage
      resource="projects"
      title="Projects"
      singular="project"
      description="Featured projects show first on the site; drag to set the order within each group."
      rowLabel={(p) => p.title}
      editorSize="wide"
      columns={[
        {
          header: 'Project',
          cell: (p) => (
            <span className="flex items-center gap-3">
              {p.images[0] ? (
                <img
                  src={p.images[0]}
                  alt=""
                  width={64}
                  height={36}
                  loading="lazy"
                  className="h-9 w-16 shrink-0 rounded-md object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-9 w-16 shrink-0 rounded-md bg-[image:var(--media-placeholder)]"
                />
              )}
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-medium text-ink">
                  {p.title}
                  {p.featured && <Badge tone="accent">Featured</Badge>}
                </span>
                <span className="block truncate text-[13px] text-ink-3">/projects/{p.slug}</span>
              </span>
            </span>
          ),
        },
        {
          header: 'Stack',
          cell: (p) => (
            <ul className="flex max-w-[260px] flex-wrap gap-x-2.5 gap-y-1">
              {p.tech_stack.slice(0, 4).map((t) => (
                <Tag key={t} label={t} />
              ))}
              {p.tech_stack.length > 4 && (
                <li className="text-xs text-ink-3">+{p.tech_stack.length - 4}</li>
              )}
            </ul>
          ),
        },
        {
          header: 'Dates',
          className: 'whitespace-nowrap',
          cell: (p) => formatDateRangeSafe(p.start_date, p.end_date),
        },
      ]}
      Editor={ProjectEditor}
    />
  )
}
