import { zodResolver } from '@hookform/resolvers/zod'
import { type ChangeEvent, useId } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { apiUrl } from '@/api'
import { Button, ErrorNotice, Input, Skeleton, Textarea } from '@/components/ui'

import {
  type AdminProfile,
  useAdminProfile,
  useInvalidate,
  useUpdateProfile,
  useUpload,
} from '../api'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/toastContext'
import { applyServerErrors, optionalUrl } from '../forms'
import { checkFile, IMAGE_TYPES, PDF_TYPES, uploadErrorText } from '../uploadRules'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120),
  title: z.string().trim().min(1, 'Enter your title.').max(120),
  headline: z.string().trim().min(1, 'Enter a headline.').max(200, 'Keep it under 200 characters.'),
  about: z
    .string()
    .trim()
    .min(1, 'Write a short about text.')
    .max(2000, 'Keep it under 2,000 characters.'),
  location: z.string().trim().min(1, 'Enter your location.').max(120),
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  github_url: optionalUrl,
  linkedin_url: optionalUrl,
})
type Values = z.infer<typeof schema>
const FIELDS = [
  'name',
  'title',
  'headline',
  'about',
  'location',
  'email',
  'github_url',
  'linkedin_url',
] as const

export function ProfilePage() {
  const { data: profile, isPending, isError, refetch, isRefetching } = useAdminProfile()

  return (
    <>
      <PageHeader
        title="Profile"
        description="Your details, photo and CV. Changes show on the site straight away."
      />
      {isPending ? (
        <Skeleton className="h-96 rounded-card" />
      ) : isError ? (
        <ErrorNotice what="your profile" onRetry={() => void refetch()} retrying={isRefetching} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <ProfileForm profile={profile} />
          <div className="flex flex-col gap-6">
            <PhotoCard profile={profile} />
            <CvCard profile={profile} />
          </div>
        </div>
      )}
    </>
  )
}

function ProfileForm({ profile }: { profile: AdminProfile }) {
  const toast = useToast()
  const update = useUpdateProfile()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: profile.name,
      title: profile.title,
      headline: profile.headline,
      about: profile.about,
      location: profile.location,
      email: profile.email,
      github_url: profile.github_url ?? '',
      linkedin_url: profile.linkedin_url ?? '',
    },
  })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await update.mutateAsync({
        ...v,
        github_url: v.github_url || null,
        linkedin_url: v.linkedin_url || null,
      })
      reset(v)
      toast('success', 'Profile saved.')
    } catch (err) {
      toast('error', applyServerErrors(err, setError, FIELDS))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card bg-surface p-5 shadow-card">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Name" error={errors.name?.message} {...register('name')} />
        <Input label="Title" error={errors.title?.message} {...register('title')} />
      </div>
      <Input
        label="Headline"
        hint="The big line in the hero."
        error={errors.headline?.message}
        {...register('headline')}
      />
      <Textarea
        label="About"
        hint="Blank lines start a new paragraph."
        className="[&_textarea]:min-h-[140px]"
        error={errors.about?.message}
        {...register('about')}
      />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input label="Location" error={errors.location?.message} {...register('location')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="GitHub"
          aside="Optional"
          placeholder="https://github.com/…"
          error={errors.github_url?.message}
          {...register('github_url')}
        />
        <Input
          label="LinkedIn"
          aside="Optional"
          placeholder="https://www.linkedin.com/in/…"
          error={errors.linkedin_url?.message}
          {...register('linkedin_url')}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          {isSubmitting ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  )
}

function useFilePicker(accept: string, onFile: (file: File) => void) {
  const id = useId()
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onFile(file)
  }
  const input = (
    <input id={id} type="file" accept={accept} className="sr-only" onChange={onChange} />
  )
  return { input, open: () => document.getElementById(id)?.click() }
}

function PhotoCard({ profile }: { profile: AdminProfile }) {
  const toast = useToast()
  const upload = useUpload()
  const update = useUpdateProfile()
  const busy = upload.isPending || update.isPending

  const picker = useFilePicker(IMAGE_TYPES, async (file) => {
    const problem = checkFile(file, IMAGE_TYPES)
    if (problem) return toast('error', problem)
    try {
      const res = await upload.mutateAsync({ file })
      await update.mutateAsync({ photo_url: res.url })
      toast('success', 'Photo updated.')
    } catch (err) {
      toast('error', uploadErrorText(err, file.name))
    }
  })

  return (
    <section aria-labelledby="photo-title" className="rounded-card bg-surface p-5 shadow-card">
      <h2 id="photo-title" className="text-base tracking-normal">
        Photo
      </h2>
      <div className="mt-3 flex items-center gap-4">
        <img
          src={profile.photo_url || '/me.jpg'}
          alt="Current profile photo"
          width={80}
          height={80}
          className="size-20 rounded-full bg-soft object-cover object-top"
        />
        <p className="text-[13px] text-ink-3">
          Square, at least 800 × 800 px. JPG, PNG, WebP or AVIF, max 5 MB.
        </p>
      </div>
      {picker.input}
      <Button variant="secondary" size="sm" className="mt-4" loading={busy} onClick={picker.open}>
        {busy ? 'Uploading…' : 'Upload new photo'}
      </Button>
    </section>
  )
}

function CvCard({ profile }: { profile: AdminProfile }) {
  const toast = useToast()
  const upload = useUpload()
  const invalidate = useInvalidate()

  const picker = useFilePicker(PDF_TYPES, async (file) => {
    const problem = checkFile(file, PDF_TYPES)
    if (problem) return toast('error', problem)
    try {
      await upload.mutateAsync({ file, setAsCv: true })
      invalidate('profile')
      toast('success', 'CV updated. "Download CV" now serves the new file.')
    } catch (err) {
      toast('error', uploadErrorText(err, file.name))
    }
  })

  return (
    <section aria-labelledby="cv-title" className="rounded-card bg-surface p-5 shadow-card">
      <h2 id="cv-title" className="text-base tracking-normal">
        CV
      </h2>
      {profile.cv_url ? (
        <p className="mt-2 text-sm text-ink-2">
          <a
            href={apiUrl('/cv')}
            target="_blank"
            rel="noopener"
            className="font-medium text-accent-ink"
          >
            Current CV ↗
          </a>
          <span className="block text-[13px] text-ink-3">
            Downloaded {profile.cv_downloads.toLocaleString()}{' '}
            {profile.cv_downloads === 1 ? 'time' : 'times'}
          </span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-ink-3">
          No CV yet, so "Download CV" is hidden on the site.
        </p>
      )}
      {picker.input}
      <Button
        variant="secondary"
        size="sm"
        className="mt-4"
        loading={upload.isPending}
        onClick={picker.open}
      >
        {upload.isPending ? 'Uploading…' : 'Upload new CV (PDF)'}
      </Button>
    </section>
  )
}
