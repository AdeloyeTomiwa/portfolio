import { expect, type Page, type Route, test } from '@playwright/test'

// Smoke tests against the production build (served by scripts/serve-dist.mjs) and the API.
// Admin login uses a real account when E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD are set (CI creates
// one in its throwaway database); otherwise the auth API is mocked, so a local run never needs
// or touches a real admin account.

const SECTIONS = [
  ['about', 'About me'],
  ['projects', 'Things I have built'],
  ['experience', 'Experience'],
  ['skills', 'Skills'],
  ['education', 'Education & certifications'],
  ['socials', 'Find me online'],
  ['contact', "Let's work together"],
] as const

/** Fail the test on uncaught errors or console errors (e.g. hydration mismatches). */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return errors
}

test('home loads with every section', async ({ page }) => {
  const errors = watchErrors(page)
  const profile = (await (await page.request.get('/api/v1/profile')).json()) as {
    name: string
    headline: string
  }

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Hi, I'm ${profile.name}`)
  await expect(page.getByText(profile.headline, { exact: false }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'See my work' })).toBeVisible()

  for (const [id, title] of SECTIONS) {
    const section = page.locator(`section#${id}`)
    await section.scrollIntoViewIfNeeded()
    await expect(section.getByRole('heading', { level: 2, name: title })).toBeVisible()
  }
  await expect(page.locator('#projects article').first()).toBeVisible()
  await expect(page.locator('#experience article').first()).toBeVisible()
  await expect(page.locator('#contact form')).toBeVisible()
  await expect(page.locator('footer')).toBeVisible()
  expect(errors).toEqual([])
})

test('a project page opens from its card and links back', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  const card = page.locator('#projects article').first()
  await card.scrollIntoViewIfNeeded()
  const title = (await card.getByRole('heading').textContent())?.trim() ?? ''
  expect(title).not.toBe('')

  await card.getByRole('link', { name: title, exact: true }).click()
  await expect(page).toHaveURL(/\/projects\/[\w-]+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(page).toHaveTitle(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  await expect(page.locator('[id^="case-study-"]')).not.toBeEmpty()

  // There is one at the top and one at the bottom of the case study.
  await page.getByRole('link', { name: 'Back to projects' }).first().click()
  await expect(page).toHaveURL(/\/#projects$/)
  expect(errors).toEqual([])
})

test('the contact form submits (mocked API)', async ({ page }) => {
  let sent: Record<string, unknown> | null = null
  await page.route('**/api/v1/contact', async (route: Route) => {
    sent = route.request().postDataJSON() as Record<string, unknown>
    await route.fulfill({ status: 201, json: { detail: 'Message received' } })
  })

  await page.goto('/#contact')
  const form = page.locator('#contact form')
  await form.getByLabel('Name').fill('Ada Lovelace')
  await form.getByLabel('Email').fill('ada@example.com')
  await form.getByLabel("What's this about?").selectOption('Collaboration')
  await form.getByLabel('Message').fill('Shall we build something together?')
  await form.getByRole('button', { name: 'Send message' }).click()

  await expect(form.getByRole('status')).toContainText('Your message has been sent')
  expect(sent).toMatchObject({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    topic: 'Collaboration',
    message: 'Shall we build something together?',
    website_url: '',
  })
  await expect(form.getByLabel('Name')).toHaveValue('')
})

const REAL_ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? '',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
}
const MOCK_ADMIN = { email: 'owner@example.com', password: 'correct horse battery staple' }

/** Stand-in for the auth and admin API, used when no real test account is configured. */
async function mockAdminApi(page: Page): Promise<void> {
  let signedIn = false
  const tokens = { access_token: 'test-token', token_type: 'bearer', expires_in: 900 }
  await page.route('**/api/v1/auth/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/login')) {
      const body = route.request().postDataJSON() as { email: string; password: string }
      signedIn = body.email === MOCK_ADMIN.email && body.password === MOCK_ADMIN.password
      return signedIn
        ? route.fulfill({ json: tokens })
        : route.fulfill({ status: 401, json: { detail: 'Invalid email or password' } })
    }
    if (path.endsWith('/refresh') && signedIn) return route.fulfill({ json: tokens })
    if (path.endsWith('/logout')) {
      signedIn = false
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
  })
  await page.route('**/api/v1/admin/**', async (route) => {
    if (route.request().headers().authorization !== 'Bearer test-token') {
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    }
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/admin/profile')) {
      return route.fulfill({
        json: {
          id: 1,
          created_at: '2026-01-01T00:00:00',
          updated_at: '2026-01-01T00:00:00',
          name: 'Test Owner',
          title: 'Engineer',
          headline: '',
          about: '',
          location: '',
          email: MOCK_ADMIN.email,
          github_url: null,
          linkedin_url: null,
          photo_url: null,
          cv_url: null,
          cv_downloads: 3,
        },
      })
    }
    return route.fulfill({ json: [] })
  })
}

test('admin login works and protects the panel', async ({ page }, info) => {
  const account = REAL_ADMIN.email && REAL_ADMIN.password ? REAL_ADMIN : MOCK_ADMIN
  // The real API allows 5 logins per minute per IP: sign in for real from one project only.
  test.skip(account === REAL_ADMIN && info.project.name !== 'desktop', 'login rate limit')
  if (account === MOCK_ADMIN) await mockAdminApi(page)

  // Signed out: the panel redirects to the login page.
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login$/)
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Password').fill('definitely-wrong')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Incorrect email or password.')

  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin\/?$/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  // The session survives a reload (refresh cookie), and logging out ends it.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.locator('button:visible', { hasText: 'Log out' }).click()
  await expect(page).toHaveURL(/\/admin\/login$/)
})
