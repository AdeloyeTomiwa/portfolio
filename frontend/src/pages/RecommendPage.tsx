import { zodResolver } from '@hookform/resolvers/zod'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { ApiError, useProfile, useSubmitTestimonial } from '@/api'
import { Turnstile } from '@/components/contact/Turnstile'
import { Seo } from '@/components/Seo'
import { Button, Container, Input, Textarea } from '@/components/ui'
import { cx } from '@/lib/cx'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ''
const QUOTE_MIN = 20
const QUOTE_MAX = 1200

// eslint-disable-next-line no-control-regex -- deliberately matching control characters
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/
const line = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .refine((v) => !CONTROL_CHARS.test(v), 'Please use a single line of plain text.')

/** Mirrors backend app/schemas/testimonial_submission.py. */
const schema = z.object({
  name: line(120).pipe(z.string().min(2, 'Please enter your full name.')),
  role: line(160).pipe(z.string().min(1, 'Please enter your job title.')),
  company: line(160),
  relationship: line(160),
  quote: z
    .string()
    .trim()
    .min(QUOTE_MIN, `Please write at least ${QUOTE_MIN} characters.`)
    .max(QUOTE_MAX, `Please keep it under ${QUOTE_MAX.toLocaleString()} characters.`),
  profile_url: z
    .string()
    .trim()
    .min(1, 'Please add your LinkedIn (or another public profile) so people can verify you.')
    .max(500)
    .refine((v) => /^https?:\/\/[^\s/]+\.[^\s]+/.test(v), 'Please use a full https:// link.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .pipe(z.email('Please enter a valid email address.')),
  consent: z.boolean().refine((v) => v, 'Please confirm this can be published.'),
  website_url: z.string(),
})
type Values = z.infer<typeof schema>

const EMPTY: Values = {
  name: '',
  role: '',
  company: '',
  relationship: '',
  quote: '',
  profile_url: '',
  email: '',
  consent: false,
  website_url: '',
}
const FIELDS = new Set<string>(Object.keys(EMPTY))

type Status = { kind: 'success' } | { kind: 'error'; message: string } | null

/** /recommend: colleagues and clients submit a testimonial; it shows once approved. */
export default function RecommendPage() {
  const { data: profile } = useProfile()
  const firstName = profile?.name.split(' ').at(-1) ?? 'me'

  return (
    <Container className="max-w-[var(--content-width)] py-14 sm:py-20">
      <Seo
        title="Recommend my work · Oluwatomiwa Adeloye"
        description="Worked with Oluwatomiwa Adeloye? Share a short recommendation for this portfolio."
        path="/recommend"
      />
      <p className="text-xs tracking-[0.14em] text-accent-ink uppercase">Testimonials</p>
      <h1 className="mt-3 text-[32px] leading-[1.15] sm:text-[40px]">Recommend my work</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-ink-3">
        Worked with {firstName}? A few honest sentences about what you built together help other
        people decide. It appears on the portfolio with your name, title and a link to your profile
        once it has been reviewed. Your email stays private.
      </p>
      <div className="mt-8 rounded-card bg-surface p-4 shadow-card sm:p-6">
        <RecommendForm />
      </div>
    </Container>
  )
}

function RecommendForm() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const submit = useSubmitTestimonial()
  const [status, setStatus] = useState<Status>(null)
  const [token, setToken] = useState<string | null>(null)
  const [turnstileReset, setTurnstileReset] = useState(0)
  const statusRef = useRef<HTMLDivElement>(null)
  const quoteLength = (useWatch({ control, name: 'quote' }) ?? '').length

  useEffect(() => {
    if (status) statusRef.current?.focus()
  }, [status])

  const onSubmit = handleSubmit(async (v) => {
    setStatus(null)
    if (TURNSTILE_SITE_KEY && !token) {
      setStatus({ kind: 'error', message: 'Please complete the spam check below.' })
      return
    }
    try {
      await submit.mutateAsync({
        name: v.name,
        role: v.role,
        company: v.company || null,
        relationship: v.relationship || null,
        quote: v.quote,
        profile_url: v.profile_url,
        email: v.email,
        consent: true,
        website_url: v.website_url,
        turnstile_token: token,
      })
      reset(EMPTY)
      setStatus({ kind: 'success' })
    } catch (err) {
      setStatus({ kind: 'error', message: describeError(err, setError) })
    } finally {
      if (TURNSTILE_SITE_KEY) setTurnstileReset((n) => n + 1)
    }
  })

  if (status?.kind === 'success') {
    return (
      <div
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="flex flex-col items-start gap-4 outline-none"
      >
        <p className="text-[15px] text-ink-2">
          Thank you! Your recommendation has been received and will appear once it has been
          reviewed.
        </p>
        <Button href="/" variant="secondary">
          Back to the portfolio
        </Button>
      </div>
    )
  }

  const sending = submit.isPending
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={sending} className="relative">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Job title"
          autoComplete="organization-title"
          placeholder="Engineering Manager"
          error={errors.role?.message}
          {...register('role')}
        />
        <Input
          label="Company"
          aside="Optional"
          autoComplete="organization"
          error={errors.company?.message}
          {...register('company')}
        />
        <Input
          label="How we worked together"
          aside="Optional"
          placeholder="We built the lending app at Crestbeam"
          error={errors.relationship?.message}
          {...register('relationship')}
        />
      </div>

      <Textarea
        label="Your recommendation"
        maxLength={QUOTE_MAX}
        aside={
          <span aria-live="off" className={cx(quoteLength >= QUOTE_MAX && 'text-danger-ink')}>
            {quoteLength.toLocaleString()}/{QUOTE_MAX.toLocaleString()}
          </span>
        }
        placeholder="What did you work on together, and what was it like?"
        className="[&_textarea]:min-h-[160px]"
        error={errors.quote?.message}
        {...register('quote')}
      />

      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="LinkedIn profile"
          type="url"
          inputMode="url"
          placeholder="https://www.linkedin.com/in/…"
          hint="Shown with your words so visitors can verify you."
          error={errors.profile_url?.message}
          {...register('profile_url')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          hint="Private. Only used to confirm it was you."
          error={errors.email?.message}
          {...register('email')}
        />
      </div>

      <ConsentCheckbox error={errors.consent?.message} {...register('consent')} />

      {/* Honeypot: off-screen and hidden from assistive tech; people never fill it in. */}
      <div aria-hidden="true" className="absolute -left-[10000px] size-px overflow-hidden">
        <label>
          Leave this field empty
          <input type="text" tabIndex={-1} autoComplete="off" {...register('website_url')} />
        </label>
      </div>

      {TURNSTILE_SITE_KEY && (
        <div className="mb-4">
          <Turnstile siteKey={TURNSTILE_SITE_KEY} onToken={setToken} resetSignal={turnstileReset} />
        </div>
      )}

      {status?.kind === 'error' && (
        <div
          ref={statusRef}
          tabIndex={-1}
          role="alert"
          className="mb-4 rounded-field bg-danger-soft px-4 py-3 text-sm text-danger-ink outline-none"
        >
          {status.message}
        </div>
      )}

      <Button type="submit" size="lg" fullWidth loading={sending}>
        {sending ? 'Sending…' : 'Send recommendation'}
      </Button>
    </form>
  )
}

function ConsentCheckbox({
  error,
  ...props
}: { error?: string } & Omit<ComponentProps<'input'>, 'type'>) {
  // Stable ids: this page is never pre-rendered, but keep the public-page rule (no useId).
  const id = 'recommend-consent'
  const errorId = `${id}-error`
  return (
    <div className="mb-5">
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent)]"
          {...props}
        />
        <label htmlFor={id} className="cursor-pointer text-sm text-ink-2">
          I agree that my name, job title, company, profile link and these words can be shown on
          this portfolio.
        </label>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-danger-ink">
          {error}
        </p>
      )}
    </div>
  )
}

function describeError(
  err: unknown,
  setError: (field: keyof Values, error: { type: string; message: string }) => void,
): string {
  if (!(err instanceof ApiError)) return 'Something went wrong. Please try again.'
  switch (err.status) {
    case 429:
      return 'Too many submissions from your network. Please try again later.'
    case 422:
      for (const fe of err.fieldErrors) {
        if (FIELDS.has(fe.field))
          setError(fe.field as keyof Values, { type: 'server', message: fe.message })
      }
      return 'Please check the highlighted fields.'
    case 400:
      return 'The spam check failed. Please complete it again and resend.'
    case 503:
      return 'The spam check is temporarily unavailable. Please try again in a moment.'
    case 0:
      return "It couldn't be sent. Check your connection and try again."
    default:
      return "It couldn't be sent. Please try again."
  }
}
