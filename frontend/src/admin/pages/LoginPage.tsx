import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { ApiError } from '@/api'
import { Button, Input, Logo } from '@/components/ui'

import { useAuth } from '../auth/authContext'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter your email address.')),
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(72, 'Passwords are at most 72 characters.'),
})
type Values = z.infer<typeof schema>

/** /admin/login (PRD FR-8). The access token stays in memory; the refresh token is a cookie. */
export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  if (status === 'authenticated') return <Navigate to={from} replace />

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null)
    try {
      await login(email, password)
      void navigate(from, { replace: true })
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? 'Too many attempts. Wait a minute, then try again.'
          : err instanceof ApiError && err.status === 401
            ? 'Incorrect email or password.'
            : 'Could not reach the server. Check your connection and try again.',
      )
    }
  })

  return (
    <main className="flex min-h-dvh items-center justify-center bg-soft px-4 py-10">
      <Helmet>
        <title>Sign in · Admin</title>
      </Helmet>
      <div className="w-full max-w-[380px]">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={onSubmit} noValidate className="rounded-card bg-surface p-6 shadow-card">
          <h1 className="mb-1 text-xl tracking-[-0.02em]">Sign in</h1>
          <p className="mb-5 text-sm text-ink-3">Owner access to edit the portfolio.</p>
          {status === 'checking' ? (
            <p role="status" className="py-6 text-center text-sm text-ink-3">
              Checking your session…
            </p>
          ) : (
            <>
              <Input
                label="Email"
                type="email"
                autoComplete="username"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register('password')}
              />
              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-field bg-danger-soft px-3 py-2 text-sm text-danger-ink"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </>
          )}
        </form>
        <p className="mt-4 text-center text-sm">
          <a href="/" className="text-ink-3 no-underline hover:text-ink">
            ← Back to the site
          </a>
        </p>
      </div>
    </main>
  )
}
