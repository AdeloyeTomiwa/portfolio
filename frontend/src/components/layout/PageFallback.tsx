import { Container, Skeleton } from '@/components/ui'

/** Shown while a lazy page's code loads. */
export function PageFallback() {
  return (
    <Container className="max-w-[760px] pt-12">
      <Skeleton shape="text" className="w-2/3 text-[40px]" />
    </Container>
  )
}
