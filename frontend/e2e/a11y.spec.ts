import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

type Theme = 'light' | 'dark'
const THEMES: Theme[] = ['light', 'dark']
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']

async function firstProjectPath(page: Page): Promise<string> {
  const res = await page.request.get('/api/v1/projects')
  const projects = (await res.json()) as { slug: string }[]
  expect(projects.length, 'the API has projects').toBeGreaterThan(0)
  return `/projects/${projects[0].slug}`
}

/** Open a page in a theme and scroll through it so deferred content (contact form) renders. */
async function open(page: Page, path: string, theme: Theme): Promise<void> {
  await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 50))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForLoadState('networkidle')
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
}

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const report = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.map((n) => `${n.target.join(' ')} ${n.failureSummary ?? ''}`).join('\n    ')}`,
  )
  expect(report, report.join('\n')).toEqual([])
}

const contactForm = (page: Page) => page.locator('#contact form')
const sendButton = (page: Page) => contactForm(page).getByRole('button', { name: 'Send message' })

for (const theme of THEMES) {
  test.describe(`axe, ${theme} theme`, () => {
    test('home', async ({ page }) => {
      await open(page, '/', theme)
      await expect(contactForm(page)).toBeAttached()
      await expectNoViolations(page)
    })

    test('project page', async ({ page }) => {
      await open(page, await firstProjectPath(page), theme)
      await expectNoViolations(page)
    })

    test('404 page', async ({ page }) => {
      await open(page, '/no-such-page', theme)
      await expectNoViolations(page)
    })

    test('recommend page with errors', async ({ page }) => {
      await open(page, '/recommend', theme)
      await page.getByRole('button', { name: 'Send recommendation' }).click()
      await expect(page.locator('[aria-invalid=true]').first()).toBeVisible()
      await expectNoViolations(page)
    })

    test('admin login', async ({ page }) => {
      await open(page, '/admin/login', theme)
      await expectNoViolations(page)
    })

    test('contact form showing errors', async ({ page }) => {
      await open(page, '/', theme)
      await sendButton(page).click()
      await expect(contactForm(page).locator('[aria-invalid=true]').first()).toBeVisible()
      await expectNoViolations(page)
    })
  })
}

test('headings: one h1 and no skipped levels', async ({ page }) => {
  for (const path of ['/', await firstProjectPath(page)]) {
    await open(page, path, 'light')
    const levels = await page
      .locator('h1, h2, h3, h4, h5, h6')
      .evaluateAll((els) => els.map((el) => Number(el.tagName[1])))
    expect(levels.filter((l) => l === 1).length, `${path}: h1 count`).toBe(1)
    for (let i = 1; i < levels.length; i++) {
      expect(
        levels[i] - levels[i - 1],
        `${path}: h${levels[i - 1]} -> h${levels[i]}`,
      ).toBeLessThanOrEqual(1)
    }
  }
})

test('images have alt text', async ({ page }) => {
  for (const path of ['/', await firstProjectPath(page)]) {
    await open(page, path, 'light')
    expect(await page.locator('img:not([alt])').count(), path).toBe(0)
  }
})

test('keyboard: every tab stop shows focus, is on screen, and the contact form is reachable', async ({
  page,
}, info) => {
  await open(page, '/', 'light')
  const stops: string[] = []
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press('Tab')
    // Give smooth-scrolling into view a moment.
    await page.waitForTimeout(30)
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      const name = (el.getAttribute('aria-label') || el.textContent || el.id || '').trim()
      return {
        label: `${el.tagName.toLowerCase()} "${name.slice(0, 40)}"`,
        ring:
          (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2) ||
          style.boxShadow !== 'none',
        size: rect.width > 0 && rect.height > 0,
        inFooter: el.closest('footer') !== null,
      }
    })
    if (!stop) break
    expect(stop.ring, `${stop.label} has a visible focus style`).toBe(true)
    expect(stop.size, `${stop.label} is visible`).toBe(true)
    if (stops.includes(stop.label) && stop.inFooter) break
    stops.push(stop.label)
  }
  await info.attach('tab order', { body: stops.join('\n'), contentType: 'text/plain' })
  const all = stops.join('\n')
  expect(all).toContain('Skip to content')
  // On small screens the section links sit behind the menu button (tested below).
  const nav = info.project.name === 'mobile' ? ['Open menu'] : ['Projects', 'Experience']
  for (const label of [...nav, 'Send message']) expect(all).toContain(label)
  expect(stops.filter((s) => /^(input|select|textarea) /.test(s)).length).toBeGreaterThanOrEqual(5)
})

test('keyboard: mobile menu opens, links are reachable, Escape closes it', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'the menu button only shows on small screens')
  await open(page, '/', 'light')
  const toggle = page.getByRole('button', { name: 'Open menu' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await page.keyboard.press('Tab')
  await expect(page.locator('#site-menu a').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#site-menu')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
})

test('contact form: labelled controls, errors linked by aria-describedby, focus on first error', async ({
  page,
}) => {
  await open(page, '/', 'light')
  const form = contactForm(page)
  const controls = form.locator('input:not([tabindex="-1"]), select, textarea')
  expect(await controls.count()).toBeGreaterThanOrEqual(5)
  for (const control of await controls.all()) {
    const label = await control.evaluate(
      (el) => (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '',
    )
    expect(label, await control.evaluate((el) => el.outerHTML.slice(0, 80))).not.toBe('')
  }
  await sendButton(page).focus()
  await page.keyboard.press('Enter')
  const invalid = form.locator('[aria-invalid=true]')
  await expect(invalid.first()).toBeFocused()
  expect(await invalid.count()).toBeGreaterThanOrEqual(3)
  for (const control of await invalid.all()) {
    const ids = ((await control.getAttribute('aria-describedby')) ?? '')
      .split(/\s+/)
      .filter(Boolean)
    const texts = await Promise.all(ids.map((id) => page.locator(`[id="${id}"]`).textContent()))
    expect(texts.join(' ').trim(), 'an error message is linked').not.toBe('')
  }
})
