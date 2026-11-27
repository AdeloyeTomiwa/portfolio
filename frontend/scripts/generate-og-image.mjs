// Renders scripts/og-image.html to public/og-image.png (1200×630) with headless Chrome.
// Usage: npm run og-image
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { launchChrome } from './chrome.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const template = pathToFileURL(resolve(here, 'og-image.html')).href
const out = resolve(here, '..', 'public', 'og-image.png')

const chrome = await launchChrome({ args: ['--allow-file-access-from-files'] })
try {
  await chrome.send('Emulation.setDeviceMetricsOverride', {
    width: 1200,
    height: 630,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await chrome.send('Page.navigate', { url: template })
  await chrome.evaluate('document.fonts.ready.then(() => true)')
  await new Promise((r) => setTimeout(r, 300))
  const { data } = await chrome.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 },
  })
  writeFileSync(out, Buffer.from(data, 'base64'))
  console.log(`wrote ${out}`)
} finally {
  chrome.close()
}
