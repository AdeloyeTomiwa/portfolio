// Serve dist/ like a production host, for local checks and Lighthouse runs:
//   - /projects/x -> dist/projects/x/index.html (pre-rendered pages)
//   - unknown routes -> dist/app-shell.html (SPA fallback), gzip, long cache for /assets
//   - /api/* proxied to API_URL (default http://localhost:8000)
// Usage: npm run serve:dist  (PORT=4180)
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const PORT = Number(process.env.PORT ?? 4180)
const API_URL = (process.env.API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json', '.xml', '.txt'])

function resolveFile(pathname) {
  const file = normalize(join(DIST, decodeURIComponent(pathname)))
  if (!file.startsWith(DIST)) return null
  if (existsSync(file) && statSync(file).isFile()) return file
  const index = join(file, 'index.html')
  if (existsSync(index)) return index
  return null
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (url.pathname.startsWith('/api/')) {
    try {
      // Forward what the API reads: auth header, refresh cookie, body type, caching hints.
      const forward = {}
      for (const name of ['accept', 'authorization', 'cookie', 'content-type', 'user-agent']) {
        if (req.headers[name]) forward[name] = req.headers[name]
      }
      const upstream = await fetch(API_URL + url.pathname + url.search, {
        method: req.method,
        headers: forward,
        body: ['GET', 'HEAD'].includes(req.method ?? 'GET') ? undefined : req,
        duplex: 'half',
        redirect: 'manual',
      })
      const headers = Object.fromEntries(upstream.headers)
      delete headers['content-encoding']
      delete headers['content-length']
      delete headers['set-cookie']
      const cookies = upstream.headers.getSetCookie()
      if (cookies.length) headers['set-cookie'] = cookies // keep each cookie separate
      res.writeHead(upstream.status, headers)
      res.end(Buffer.from(await upstream.arrayBuffer()))
    } catch {
      res.writeHead(502).end('API unreachable')
    }
    return
  }
  const fallback = existsSync(join(DIST, 'app-shell.html'))
    ? join(DIST, 'app-shell.html')
    : join(DIST, 'index.html')
  const file = resolveFile(url.pathname) ?? fallback
  const ext = extname(file)
  let body = readFileSync(file)
  const headers = {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': url.pathname.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  }
  if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
    body = gzipSync(body)
    headers['content-encoding'] = 'gzip'
  }
  res.writeHead(200, headers)
  res.end(body)
}).listen(PORT, () => console.log(`dist served at http://localhost:${PORT} (API: ${API_URL})`))
