import { useQuery } from '@tanstack/react-query'
import { Helmet } from 'react-helmet-async'

import { getHealth } from '@/lib/api.ts'

/** Placeholder page: proves the frontend can reach the API. Replaced by the real site later. */
export default function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })

  let status: { text: string; tone: string }
  if (health.isPending) status = { text: 'Checking API…', tone: 'text-zinc-500' }
  else if (health.isError || health.data.status !== 'ok')
    status = { text: 'API unreachable', tone: 'text-red-600' }
  else status = { text: 'API ok', tone: 'text-accent' }

  return (
    <main className="mx-auto flex min-h-dvh max-w-content flex-col items-center justify-center gap-4 px-6 text-center">
      <Helmet>
        <title>Oluwatomiwa Adeloye · Full Stack Software Engineer</title>
      </Helmet>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Adeloye Oreoluwa Oluwatomiwa
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">Portfolio scaffold</p>
      <p role="status" aria-live="polite" className={`font-mono text-lg ${status.tone}`}>
        {status.text}
      </p>
      {health.data && (
        <p className="font-mono text-xs text-zinc-500">
          v{health.data.version} · db {health.data.database}
        </p>
      )}
    </main>
  )
}
