// Runs after `vite build` (PRD FR-12):
//   1. robots.txt and sitemap.xml for SITE_URL
//   2. pre-renders "/" and every /projects/:slug to static HTML so crawlers and link previews
//      see real content. The page's API data is embedded so the app starts without skeletons.
//
// Env:
//   SITE_URL / VITE_SITE_URL   public origin, e.g. https://oluwatomiwa.dev (required in production)
//   API_ORIGIN                 FastAPI backend origin; Vercel proxies /api/* to it (dist/vercel.json)
//   PRERENDER_API_URL          API to read content from (default VITE_API_URL, then API_ORIGIN,
//                              else localhost:8000)
//   PRERENDER=0                skip pre-rendering; PRERENDER=1 make any problem fail the build
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findChrome, launchChrome } from './chrome.mjs'

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const SITE_URL = (
  process.env.SITE_URL ||
  process.env.VITE_SITE_URL ||
  'http://localhost:5180'
).replace(/\/$/, '')
// Public origin of the FastAPI backend, e.g. https://portfolio-api.onrender.com (Vercel proxy).
const API_ORIGIN = (process.env.API_ORIGIN ?? '').replace(/\/$/, '')
const API_URL = (
  process.env.PRERENDER_API_URL ||
  process.env.VITE_API_URL ||
  API_ORIGIN ||
  'http://localhost:8000'
).replace(/\/$/, '')
const MODE = process.env.PRERENDER // "0" = off, "1" = required
const log = (msg) => console.log(`[postbuild] ${msg}`)
const fail = (msg) => {
  if (MODE === '1') throw new Error(msg)
  log(`WARNING: ${msg}`)
}

if (!process.env.SITE_URL && !process.env.VITE_SITE_URL) {
  log(
    `WARNING: SITE_URL is not set; using ${SITE_URL}. Set it to your domain for production builds.`,
  )
}

// --- 0. Vercel routing and headers (dist/vercel.json) ------------------------------------------
// Vercel serves existing files first (pre-rendered pages, assets), then these rules in order:
//   /api/*  -> the FastAPI backend (API_ORIGIN), proxied so the browser stays on the site's origin
//              (first-party admin cookie, no CORS, CSP connect-src 'self')
//   /*      -> app-shell.html: client-rendered routes (admin, 404, projects added after the build)
const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://plausible.io; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://res.cloudinary.com; font-src 'self'; connect-src 'self' https://plausible.io; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}
const toHeaders = (obj) => Object.entries(obj).map(([key, value]) => ({ key, value }))
const vercelConfig = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  // dist/ is uploaded as-is (vercel deploy dist): no build on Vercel.
  framework: null,
  buildCommand: '',
  installCommand: '',
  outputDirectory: '.',
  rewrites: [
    ...(API_ORIGIN ? [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }] : []),
    { source: '/((?!assets/).*)', destination: '/app-shell.html' },
  ],
  headers: [
    {
      source: '/assets/(.*)',
      headers: toHeaders({ 'Cache-Control': 'public, max-age=31536000, immutable' }),
    },
    { source: '/(.*)', headers: toHeaders(SECURITY_HEADERS) },
  ],
}
writeFileSync(join(DIST, 'vercel.json'), `${JSON.stringify(vercelConfig, null, 2)}\n`)

log(`wrote vercel.json: /api/* -> ${API_ORIGIN || '(no API_ORIGIN: not proxied)'}`)
// VERCEL is set in Vercel's own build environment.
if (!API_ORIGIN && process.env.VERCEL) {
  throw new Error('API_ORIGIN is not set: the deployed site would have no API (/api/* not proxied)')
}

// --- 1. Content routes from the API -------------------------------------------------------
let projects = []
try {
  const res = await fetch(`${API_URL}/api/v1/projects`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  projects = await res.json()
  log(`${projects.length} projects from ${API_URL}`)
} catch (err) {
  fail(
    `could not read projects from ${API_URL} (${err.message}); sitemap and pre-render cover "/" only`,
  )
}
const routes = ['/', ...projects.map((p) => `/projects/${p.slug}`)]

// The owner's email must never be baked into static HTML (anti-scraping, PRD §9).
let ownerEmail = ''
try {
  ownerEmail = (await (await fetch(`${API_URL}/api/v1/profile`)).json()).email ?? ''
} catch {
  /* no profile: nothing to protect */
}

/** Blank the email in the embedded profile data; the browser re-fetches the profile on load. */
function redact(state) {
  for (const query of state?.queries ?? []) {
    if (query.queryKey?.[0] === 'profile' && query.state?.data?.email) {
      query.state.data.email = ''
      query.state.dataUpdatedAt = 0 // mark stale so the real profile is fetched straight away
    }
  }
  return state
}

// --- 2. robots.txt and sitemap.xml --------------------------------------------------------
writeFileSync(
  join(DIST, 'robots.txt'),
  [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /styleguide',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n'),
)
const today = new Date().toISOString().slice(0, 10)
const entry = (path, lastmod, priority) =>
  `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
writeFileSync(
  join(DIST, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entry('/', today, '1.0'),
    ...projects.map((p) =>
      entry(`/projects/${p.slug}`, (p.updated_at ?? today).slice(0, 10), '0.8'),
    ),
    '</urlset>',
    '',
  ].join('\n'),
)
log(`wrote robots.txt and sitemap.xml (${routes.length} URLs) for ${SITE_URL}`)

// --- 3. Pre-render ------------------------------------------------------------------------
if (MODE === '0') {
  log('PRERENDER=0: skipping pre-render')
} else if (!findChrome()) {
  fail('Chrome not found (set CHROME_PATH); skipping pre-render, pages stay client-rendered')
} else if (projects.length === 0 && MODE !== '1') {
  fail('no API content; skipping pre-render rather than snapshotting empty pages')
} else {
  await prerender(routes)
}

async function prerender(paths) {
  // Keep the untouched SPA shell: unknown routes (admin, 404) must be served from it, not
  // from the pre-rendered home page. Point your host's SPA fallback at /app-shell.html.
  copyFileSync(join(DIST, 'index.html'), join(DIST, 'app-shell.html'))
  const shell = readFileSync(join(DIST, 'app-shell.html'))
  const server = await serveDist(shell)
  const origin = `http://localhost:${server.address().port}`
  // --disable-web-security: a production build calls the API on its own origin (CORS).
  const chrome = await launchChrome({ args: ['--disable-web-security'] })
  try {
    await chrome.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', {
      source: 'window.__PRERENDER__ = true',
    })
    for (const path of paths) {
      await chrome.send('Page.navigate', { url: origin + path })
      await waitUntilSettled(chrome)
      const { html, state, title } = await chrome.evaluate(`(() => {
        document.documentElement.removeAttribute('data-theme') // re-applied before paint on load
        // HTML parsing merges adjacent text nodes ("Lagos, Nigeria" + " · Open to…"), which
        // breaks hydration. Separate them with <!-- --> like React's server renderer does.
        const walker = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT)
        const texts = []
        while (walker.nextNode()) texts.push(walker.currentNode)
        for (const t of texts) if (t.nextSibling?.nodeType === Node.TEXT_NODE) t.after(document.createComment(' '))
        return {
          html: '<!doctype html>\\n' + document.documentElement.outerHTML,
          state: JSON.stringify(window.__getQueryState ? window.__getQueryState() : null),
          title: document.title,
        }
      })()`)
      const safeState = JSON.stringify(redact(JSON.parse(state))).replace(/</g, '\\u003c') // never close the <script>
      if (ownerEmail && html.includes(ownerEmail)) {
        throw new Error(`${path}: the owner's email address appears in the rendered HTML`)
      }
      // useId() values ("_r_3_") baked into static HTML collide with ids React creates after
      // hydration (e.g. a form's label/input pairs); public pages must use stable ids.
      const baked = html.match(/\s(?:id|for|aria-[a-z]+)="_r_[^"]*"/)
      if (baked) fail(`${path}: useId() value baked into the HTML (${baked[0].trim()})`)
      const out = html
        // Lazy chunks add <link rel="modulepreload"> with absolute URLs of this temporary
        // server; make every such URL site-relative so nothing points at localhost:<port>.
        .replaceAll(origin, '')
        // The HTML is complete and works without JS (links, scrolling), so the app's JS must not
        // compete with HTML/CSS for bandwidth before the first paint: drop all JS preload hints
        // (lazy chunks are fetched on demand anyway).
        .replace(/<link\b[^>]*\brel="modulepreload"[^>]*>/g, '')
        .replace('</body>', `<script>window.__QUERY_STATE__=${safeState}</script></body>`)
        // <HydrationBoundary> placeholders -> React's Suspense markers, so each below-the-fold
        // section hydrates as its own task (see src/components/HydrationBoundary.tsx).
        .replaceAll('<template data-hydration-start=""></template>', '<!--$-->')
        .replaceAll('<template data-hydration-end=""></template>', '<!--/$-->')
        // ...and start downloading + running the entry module only after the first frame.
        .replace(
          /<script type="module" crossorigin(?:="")? src="([^"]+)"><\/script>/,
          (_, src) =>
            `<script>requestAnimationFrame(function(){setTimeout(function(){var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src='${src}';document.head.appendChild(s)},0)})</script>`,
        )
      if (/localhost:\d+/.test(out.replaceAll(SITE_URL, ''))) {
        fail(`${path}: a localhost URL is still present in the HTML`)
      }
      const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html')
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, out)
      log(`pre-rendered ${path} -> ${file.replace(DIST, 'dist')} ("${title}")`)
    }
  } finally {
    chrome.close()
    server.close()
  }
}

/** Wait until loading skeletons are gone and the DOM stops changing (max 20 s). */
async function waitUntilSettled(chrome) {
  const started = Date.now()
  let last = -1
  let stable = 0
  while (Date.now() - started < 20000) {
    await new Promise((r) => setTimeout(r, 250))
    const { size, loading } = await chrome.evaluate(`({
      size: document.body.innerHTML.length,
      // [data-deferred] placeholders load on approach by design (e.g. the contact form).
      loading: !!document.querySelector('main [role=status][aria-label^="Loading"]:not([data-deferred]), main [aria-busy="true"]') || !document.querySelector('main h1'),
    })`)
    stable = !loading && size === last ? stable + 1 : 0
    last = size
    if (stable >= 3) return
  }
  fail('page did not settle within 20 s; snapshot may be incomplete')
}

/** Static server for dist/ with SPA fallback and an /api proxy (used only while pre-rendering). */
function serveDist(shell) {
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.woff2': 'font/woff2',
    '.json': 'application/json',
    '.xml': 'application/xml',
    '.txt': 'text/plain',
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.startsWith('/api/')) {
      try {
        const upstream = await fetch(API_URL + url.pathname + url.search)
        res.writeHead(upstream.status, {
          'content-type': upstream.headers.get('content-type') ?? 'application/json',
        })
        res.end(Buffer.from(await upstream.arrayBuffer()))
      } catch {
        res.writeHead(502).end()
      }
      return
    }
    const file = normalize(join(DIST, decodeURIComponent(url.pathname)))
    if (file.startsWith(DIST) && existsSync(file) && extname(file)) {
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
      res.end(readFileSync(file))
    } else {
      res.writeHead(200, { 'content-type': 'text/html' }).end(shell)
    }
  })
  return new Promise((resolve) => server.listen(0, () => resolve(server)))
}
