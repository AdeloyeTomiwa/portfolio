import { useLocation } from 'react-router-dom'

import { Button, Container } from '@/components/ui'
import { Seo } from '@/components/Seo'

interface NotFoundPageProps {
  title?: string
  message?: string
}

/** 404 for unknown routes and unknown project slugs. */
export default function NotFoundPage({
  title = 'Page not found',
  message = "The page you're looking for doesn't exist or has moved.",
}: NotFoundPageProps) {
  const { pathname } = useLocation()
  return (
    <Container className="flex flex-1 flex-col items-center justify-center py-24 text-center">
      <Seo title={`${title} · Oluwatomiwa Adeloye`} description={message} path={pathname} noindex />
      <p className="font-mono text-sm text-accent-ink">404</p>
      <h1 className="mt-2 text-[28px] tracking-[-0.02em]">{title}</h1>
      <p className="mt-2.5 max-w-[44ch] text-base text-ink-3">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button href="/">Go home</Button>
        <Button href="/#projects" variant="secondary">
          See projects
        </Button>
      </div>
    </Container>
  )
}
