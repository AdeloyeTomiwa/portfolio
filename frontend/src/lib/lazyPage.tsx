import { type ComponentType, lazy, type ReactNode, Suspense } from 'react'

export interface LazyPage<P extends object> {
  (props: P): ReactNode
  /** Load the module now. Await it before hydrating a pre-rendered page that uses it. */
  preload: () => Promise<unknown>
}

/**
 * Like React.lazy, but once the module is loaded the page renders directly, without a
 * <Suspense> boundary. That matters for hydration: pre-rendered HTML has no Suspense markers,
 * so a pre-rendered route must be preloaded and rendered boundary-free to hydrate cleanly.
 */
export function lazyPage<P extends object>(
  factory: () => Promise<{ default: ComponentType<P> }>,
  fallback: ReactNode,
): LazyPage<P> {
  let Loaded: ComponentType<P> | null = null
  const load = () =>
    factory().then((mod) => {
      Loaded = mod.default
      return mod
    })
  const Lazy = lazy(load)

  const Page = (props: P) => {
    const Component = Loaded
    if (Component) return <Component {...props} />
    return (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    )
  }
  Page.preload = load
  return Page
}
