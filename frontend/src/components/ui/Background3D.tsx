import { useEffect, useRef, useSyncExternalStore } from 'react'

import { isPrerendering } from '@/lib/site'

/**
 * Fixed, decorative 3D background for the whole app (site and admin): a slowly rotating
 * particle globe with two orbit rings, in the brand purple and yellow, plus two soft glows.
 *
 * - Plain canvas 2D with a perspective projection: no 3D library, a few KB.
 * - Rendered only on the client after hydration (never baked into pre-rendered HTML).
 * - Reduced motion: one still frame, no animation loop, no pointer tracking.
 * - Pauses while the tab is hidden; device pixel ratio capped at 1.5.
 * - Colours come from the --bg3d-* tokens, so it follows the theme.
 */
export function Background3D() {
  const onClient = useSyncExternalStore(
    noopSubscribe,
    () => !isPrerendering(),
    () => false,
  )
  if (!onClient) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_12%_8%,var(--glow-purple),transparent_70%),radial-gradient(45%_40%_at_92%_96%,var(--glow-yellow),transparent_70%)]" />
      <Globe />
    </div>
  )
}

const noopSubscribe = () => () => {}

interface Point {
  x: number
  y: number
  z: number
  yellow: boolean
}

/** Points on a unit sphere (Fibonacci lattice); every 7th one is yellow. */
function spherePoints(count: number): Point[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const phi = i * golden
    return { x: Math.cos(phi) * r, y, z: Math.sin(phi) * r, yellow: i % 7 === 0 }
  })
}

/** A tilted circle of points around the globe. */
function ringPoints(count: number, radius: number, tilt: number, yellow: boolean): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    const x = Math.cos(a) * radius
    const z = Math.sin(a) * radius
    return { x, y: -z * Math.sin(tilt), z: z * Math.cos(tilt), yellow }
  })
}

function Globe() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 1000px)').matches
    const sphere = spherePoints(small ? 360 : 620)
    const ringA = ringPoints(small ? 90 : 140, 1.45, 1.15, true)
    const ringB = ringPoints(small ? 110 : 170, 1.8, -0.55, false)

    // Canvas can't resolve var(), so read the theme tokens (tokens.css) and re-read on theme change.
    const colors = { purple: '', yellow: '' }
    const readColors = () => {
      const css = getComputedStyle(document.documentElement)
      colors.purple = css.getPropertyValue('--bg3d-purple').trim()
      colors.yellow = css.getPropertyValue('--bg3d-yellow').trim()
    }
    readColors()
    const themeObserver = new MutationObserver(() => {
      readColors()
      if (reduceMotion) draw(0)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    let width = 0
    let height = 0
    let dpr = 1
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (reduceMotion) draw(0)
    }

    // Pointer tilt (eased), and a gentle drift with scroll.
    const target = { x: 0, y: 0 }
    const tilt = { x: 0, y: 0 }
    const onPointer = (e: PointerEvent) => {
      target.x = (e.clientX / width - 0.5) * 2
      target.y = (e.clientY / height - 0.5) * 2
    }

    const FOV = 3.2
    const project = (p: Point, rotY: number, rotX: number, cx: number, cy: number, r: number) => {
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const x1 = p.x * cosY + p.z * sinY
      const z1 = -p.x * sinY + p.z * cosY
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)
      const y2 = p.y * cosX - z1 * sinX
      const z2 = p.y * sinX + z1 * cosX
      const scale = FOV / (FOV + z2)
      return { sx: cx + x1 * r * scale, sy: cy + y2 * r * scale, z: z2, scale }
    }

    function draw(time: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      const desktop = width > 1000
      const r = Math.min(width, height) * (desktop ? 0.27 : 0.36)
      const scrollDrift = Math.min(window.scrollY, 1200) * 0.06
      // Desktop: sit beside the 760px content column (cropped at the edge) so it never covers text.
      const cx = desktop ? Math.max(width * 0.8, width / 2 + 380 + r * 0.85) : width * 0.5
      const cy = (desktop ? height * 0.42 : height * 0.3) - scrollDrift
      const spin = time * 0.00011
      const rotX = 0.38 + tilt.y * 0.22
      const rotY = spin + tilt.x * 0.35

      // Faint spiral "wireframe" through the lattice, then the points front-to-back shaded.
      ctx.globalAlpha = 0.1
      ctx.strokeStyle = colors.purple
      ctx.lineWidth = 0.6
      ctx.beginPath()
      sphere.forEach((p, i) => {
        const q = project(p, rotY, rotX, cx, cy, r)
        if (i === 0) ctx.moveTo(q.sx, q.sy)
        else ctx.lineTo(q.sx, q.sy)
      })
      ctx.stroke()

      const dots = (points: Point[], ry: number, rx: number, size: number) => {
        for (const p of points) {
          const q = project(p, ry, rx, cx, cy, r)
          const depth = (1 - q.z) / 2 // 1 = nearest, 0 = farthest
          ctx.globalAlpha = 0.12 + 0.78 * Math.max(0, Math.min(1, depth))
          ctx.fillStyle = p.yellow ? colors.yellow : colors.purple
          ctx.beginPath()
          ctx.arc(q.sx, q.sy, size * q.scale * (p.yellow ? 1.25 : 1), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      dots(ringB, -spin * 1.6 + tilt.x * 0.35, rotX + 0.1, 1.05)
      dots(sphere, rotY, rotX, 1.35)
      dots(ringA, spin * 2.2 + tilt.x * 0.35, rotX - 0.15, 1.15)
      ctx.globalAlpha = 1
    }

    resize()
    window.addEventListener('resize', resize)

    if (reduceMotion) {
      draw(0)
      return () => {
        window.removeEventListener('resize', resize)
        themeObserver.disconnect()
      }
    }

    let frame = 0
    const loop = (time: number) => {
      tilt.x += (target.x - tilt.x) * 0.04
      tilt.y += (target.y - tilt.y) * 0.04
      draw(time)
      frame = requestAnimationFrame(loop)
    }
    const onVisibility = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden) frame = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
      themeObserver.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={ref}
      className="absolute inset-0 size-full opacity-60 max-lg:opacity-35 [:root[data-theme='light']_&]:opacity-45 max-lg:[:root[data-theme='light']_&]:opacity-25"
    />
  )
}
