import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { ApiError, type ContactTopic, useSendContact } from '@/api'
import { Button, Input, Select, Textarea } from '@/components/ui'
import { track } from '@/lib/analytics'
import { cx } from '@/lib/cx'

import {
  type ContactFormInput,
  type ContactFormValues,
  contactSchema,
  EMPTY_FORM,
  MESSAGE_MAX,
  TOPICS,
} from './contactSchema'
import { Turnstile } from './Turnstile'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ''
const FIELDS = new Set<keyof ContactFormInput>([
  'name',
  'email',
  'company_or_website',
  'topic',
  'message',
])

type Status = { kind: 'success' } | { kind: 'error'; message: string; canRetry: boolean } | null

/** Contact form (PRD FR-3 to FR-5): client checks mirror the API; server errors map to fields. */
export default function ContactForm() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<ContactFormInput, unknown, ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY_FORM,
    // Validate on submit, then live while correcting; no errors pop up on a fresh or reset form.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const send = useSendContact()
  const [status, setStatus] = useState<Status>(null)
  const [token, setToken] = useState<string | null>(null)
  const [turnstileReset, setTurnstileReset] = useState(0)
  const statusRef = useRef<HTMLDivElement>(null)
  const messageLength = (useWatch({ control, name: 'message' }) ?? '').length

  // Move focus to the outcome so keyboard and screen-reader users hear it.
  useEffect(() => {
    if (status) statusRef.current?.focus()
  }, [status])

  const onSubmit = handleSubmit(async (values) => {
    setStatus(null)
    if (TURNSTILE_SITE_KEY && !token) {
      setStatus({
        kind: 'error',
        message: 'Please complete the spam check below.',
        canRetry: false,
      })
      return
    }
    try {
      await send.mutateAsync({
        name: values.name,
        email: values.email,
        company_or_website: values.company_or_website || null,
        topic: values.topic as ContactTopic,
        message: values.message,
        website_url: values.website_url,
        turnstile_token: token,
      })
      reset(EMPTY_FORM)
      setStatus({ kind: 'success' })
      track('contact_submit', { topic: values.topic })
    } catch (err) {
      setStatus(
        describeError(err, (field, message) => {
          if (FIELDS.has(field as keyof ContactFormInput)) {
            setError(field as keyof ContactFormInput, { type: 'server', message })
          }
        }),
      )
    } finally {
      // A Turnstile token is single-use: get a fresh one for the next attempt.
      if (TURNSTILE_SITE_KEY) setTurnstileReset((n) => n + 1)
    }
  })

  const sending = send.isPending

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={sending} className="relative">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Input
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Company or website"
          aside="Optional"
          autoComplete="organization"
          error={errors.company_or_website?.message}
          {...register('company_or_website')}
        />
        <Select
          label="What's this about?"
          placeholder="Choose one"
          options={TOPICS.map((t) => ({ value: t, label: t }))}
          error={errors.topic?.message}
          {...register('topic')}
        />
      </div>

      <Textarea
        label="Message"
        maxLength={MESSAGE_MAX}
        aside={
          <span aria-live="off" className={cx(messageLength >= MESSAGE_MAX && 'text-danger-ink')}>
            {messageLength.toLocaleString()}/{MESSAGE_MAX.toLocaleString()}
          </span>
        }
        placeholder="Tell me about the role or project, timelines and anything else useful."
        className="[&_textarea]:min-h-[150px] sm:[&_textarea]:min-h-[200px] lg:[&_textarea]:min-h-[240px]"
        error={errors.message?.message}
        {...register('message')}
      />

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

      {status && (
        <div
          ref={statusRef}
          tabIndex={-1}
          role={status.kind === 'success' ? 'status' : 'alert'}
          className={cx(
            'mb-4 flex flex-wrap items-center justify-between gap-3 rounded-field px-4 py-3 text-sm outline-none',
            status.kind === 'success'
              ? 'bg-success-soft text-success-ink'
              : 'bg-danger-soft text-danger-ink',
          )}
        >
          <span>
            {status.kind === 'success'
              ? "Thanks! Your message has been sent. I'll get back to you soon."
              : status.message}
          </span>
          {status.kind === 'error' && status.canRetry && (
            <Button type="submit" variant="secondary" size="sm" disabled={sending}>
              Try again
            </Button>
          )}
        </div>
      )}

      <Button type="submit" size="lg" fullWidth loading={sending}>
        {sending ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  )
}

function describeError(
  err: unknown,
  setFieldError: (field: string, message: string) => void,
): Status {
  if (!(err instanceof ApiError)) {
    return { kind: 'error', message: 'Something went wrong. Please try again.', canRetry: true }
  }
  switch (err.status) {
    case 429:
      return {
        kind: 'error',
        message: 'Too many messages, please try again later.',
        canRetry: false,
      }
    case 422:
      for (const fe of err.fieldErrors) setFieldError(fe.field, fe.message)
      return { kind: 'error', message: 'Please check the highlighted fields.', canRetry: false }
    case 400:
      return {
        kind: 'error',
        message: 'The spam check failed. Please complete it again and resend.',
        canRetry: false,
      }
    case 503:
      return {
        kind: 'error',
        message: 'The spam check is temporarily unavailable. Please try again in a moment.',
        canRetry: true,
      }
    case 0:
      return {
        kind: 'error',
        message: "Your message couldn't be sent. Check your connection and try again.",
        canRetry: true,
      }
    default:
      return {
        kind: 'error',
        message: "Your message couldn't be sent. Please try again.",
        canRetry: true,
      }
  }
}
