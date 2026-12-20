import { expect, test } from '@playwright/test'

const widths = [360, 390, 430, 768, 1024, 1280, 1440, 1920]
const authRoutes = ['/login', '/register', '/forgot-password', '/reset-password']

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
}

test.describe('signed-out responsive experience', () => {
  for (const width of widths) {
    test(`welcome page and navigation fit ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 })
      const runtimeErrors: string[] = []
      if (width === 390) {
        page.on('pageerror', (error) => runtimeErrors.push(error.message))
        page.on('console', (message) => { if (message.type() === 'error') runtimeErrors.push(message.text()) })
      }
      await page.goto('/')
      await expect(page.getByRole('heading', { name: 'Good things are closer.' })).toBeVisible()
      await expect(page.getByText('Listings become available after you sign in.')).toBeVisible()
      await expect(page.locator('.product-card')).toHaveCount(0)
      await expect(page.getByRole('heading', { name: 'Browse by category' })).toHaveCount(0)
      await expectNoHorizontalOverflow(page)
      await expect(page.locator('nav[aria-label="Mobile bottom navigation"]')).toHaveCount(0)
      await expect(page.getByRole('link', { name: 'Sign in to explore' }).first()).toBeVisible()

      const heroImage = page.getByRole('img', { name: 'Friends enjoying time together in a neighbourhood community' })
      await expect(heroImage).toBeVisible()
      await expect.poll(() => heroImage.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true)

      if (width === 390 || width === 1440) {
        await page.screenshot({ path: testInfo.outputPath(`guest-home-${width}.png`), fullPage: true })
      }
      if (width === 390) expect(runtimeErrors).toEqual([])
    })
  }
})

test('long availability badges do not overlap category badges on responsive product cards', async ({ page }) => {
  for (const width of [360, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const boxes = await page.evaluate(() => {
      const host = document.createElement('div')
      host.style.cssText = 'position:fixed;left:12px;top:12px;width:min(170px,calc(100vw - 24px));z-index:9999'
      host.innerHTML = '<a class="product-card" style="display:block;width:100%"><div class="product-card__media"><span class="product-card__status product-card__status--availability product-card__status--unavailable">Unavailable until 22 Dec 2026</span><span class="product-card__category">Electronics &amp; Gadgets</span></div></a>'
      document.body.append(host)
      const media = host.querySelector('.product-card__media')?.getBoundingClientRect()
      const status = host.querySelector('.product-card__status')?.getBoundingClientRect()
      const category = host.querySelector('.product-card__category')?.getBoundingClientRect()
      host.remove()
      if (!media || !status || !category) return null
      return {
        overlaps: status.left < category.right && status.right > category.left && status.top < category.bottom && status.bottom > category.top,
        statusInMedia: status.left >= media.left && status.right <= media.right && status.top >= media.top && status.bottom <= media.bottom,
      }
    })
    expect(boxes, 'availability and category labels should be measurable').not.toBeNull()
    expect(boxes?.overlaps, 'availability must not cover the category label at ' + width + 'px').toBe(false)
    expect(boxes?.statusInMedia, 'availability must remain inside the photo at ' + width + 'px').toBe(true)
  }
})

test('mobile navigation and footer links have useful destinations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Our story' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { name: 'A useful thing should never have to sit unused.' })).toBeVisible()

  await page.locator('footer a[href="/#how-it-works"]').click()
  await expect(page).toHaveURL(/\/#how-it-works$/)
  await expect.poll(() => page.locator('#how-it-works').evaluate((element) => Math.abs(element.getBoundingClientRect().top) < 140)).toBe(true)
  await page.locator('footer a[href="/login"]').click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Log in to ShareHub' })).toBeVisible()
})

test('install notice opens the browser app installation prompt', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    // Exercise the beforeinstallprompt fallback explicitly, independent of
    // whether this Playwright Chromium build also exposes navigator.install.
    Object.defineProperty(navigator, 'install', { configurable: true, value: undefined })
    const installEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: 'accepted'; platform: string }>
    }
    installEvent.prompt = async () => { sessionStorage.setItem('sharehub-install-prompt-called', 'yes') }
    installEvent.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' })
    window.dispatchEvent(installEvent)
  })

  const notice = page.getByRole('status', { name: 'Install ShareHub' })
  await expect(notice).toBeVisible()
  await notice.getByRole('button', { name: 'Install app' }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('sharehub-install-prompt-called'))).toBe('yes')
  await expect(notice).toHaveCount(0)
})

test('install notice stays open until dismissed', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    const installEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: 'dismissed'; platform: string }>
    }
    installEvent.prompt = async () => undefined
    installEvent.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' })
    window.dispatchEvent(installEvent)
  })
  const notice = page.getByRole('status', { name: 'Install ShareHub' })
  await expect(notice).toBeVisible()
  await expect(notice.getByRole('button', { name: 'Install app' })).toBeVisible()
  await expect(notice.getByRole('button', { name: 'How to install' })).toHaveCount(0)
  await notice.getByRole('button', { name: 'Dismiss install prompt' }).click()
  await expect(notice).toHaveCount(0)
})

test('About page portrait, location, and layout fit all supported widths', async ({ page }, testInfo) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 })
    await page.goto('/about')
    await expect(page.getByRole('heading', { name: 'A useful thing should never have to sit unused.' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Portrait of ShareHub founder Thushar K S' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Avalahalli area/ })).toHaveAttribute('href', 'https://share.google/yIWUP9ETf5rzoKFkr')
    await expectNoHorizontalOverflow(page)
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: testInfo.outputPath(`about-${width}.png`), fullPage: true })
    }
  }
})

test('authentication pages remain usable on mobile and desktop', async ({ page }, testInfo) => {
  for (const [device, width, height] of [['mobile', 360, 800], ['mobile-standard', 390, 844], ['mobile-large', 430, 900], ['desktop', 1440, 1000]] as const) {
    await page.setViewportSize({ width, height })
    for (const route of authRoutes) {
      await page.goto(route)
      await expect(page.getByRole('main')).toBeVisible()
      await expectNoHorizontalOverflow(page)
      if ((route === '/login' && (device === 'mobile-standard' || device === 'desktop')) || (route === '/register' && device === 'mobile-standard')) {
        await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}-${device}.png`), fullPage: true })
      }
    }
  }
  await page.goto('/login')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Enter a valid email address.')).toBeVisible()
})

test('private marketplace routes send signed-out users to login', async ({ page }) => {
  const routes = [
    '/listings/00000000-0000-4000-8000-000000000000',
    '/profiles/00000000-0000-4000-8000-000000000000',
    '/dashboard',
    '/profile',
    '/inbox',
    '/inbox/00000000-0000-4000-8000-000000000000',
    '/my-listings',
    '/listings/new',
    '/my-listings/00000000-0000-4000-8000-000000000000/edit',
  ]
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 })
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/login$/)
      await expectNoHorizontalOverflow(page)
    }
  }
})

test('invalid routes show a useful not-found page and home navigation works', async ({ page }) => {
  await page.goto('/this-route-does-not-exist')
  await expect(page.getByRole('heading', { name: 'We couldn’t find that page' })).toBeVisible()
  await page.getByRole('link', { name: /back to sharehub/i }).click()
  await expect(page).toHaveURL(/\/$/)
})
