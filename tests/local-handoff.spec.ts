import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test'
import { readFile, readdir } from 'node:fs/promises'
import pg from 'pg'

const runId = 'qa-' + Date.now().toString(36)
const phone = '+1 202 555 0143'
const departure = '2099-02-11'
const cover = '/catalog-photos/groups/couple.jpg'
const video = '/Instagram_videos/compressed/reel_01.mp4'
const fixture = {
  destination: 'QA Valley ' + runId,
  package: 'QA Couple Journey ' + runId,
  stay: 'QA Lodge ' + runId,
  offer: 'QA Travel Offer ' + runId,
  reel: 'QA Travel Reel ' + runId,
  customer: 'QA Traveller ' + runId,
}

let api: APIRequestContext
let staffContext: BrowserContext
let staff: Page
let adminHeaders: Record<string, string> | undefined
let bookingId: string
const cleanups: Array<() => Promise<unknown>> = []

async function json(path: string, options?: Parameters<APIRequestContext['fetch']>[1]) {
  const response = await api.fetch('/api/' + path, options)
  expect(response.ok(), path + ': ' + response.status()).toBeTruthy()
  if (response.status() === 204) return undefined
  return response.json()
}

async function adminWrite(method: string, path: string, data?: object) {
  return json(path, { method, headers: adminHeaders, data })
}

async function createFixture(route: string, id: string, data: object) {
  await adminWrite('POST', route, data)
  cleanups.unshift(() => adminWrite('DELETE', route + '/' + id))
}

async function go(page: Page, route: string) {
  await page.goto('/#/' + route, { waitUntil: 'domcontentloaded' })
}

async function saveFromPanel(button: string, method: string, endpoint: string) {
  const [response] = await Promise.all([
    staff.waitForResponse((value) => new URL(value.url()).pathname === '/api/' + endpoint && value.request().method() === method),
    staff.getByRole('button', { name: button, exact: true }).click(),
  ])
  expect(response.ok(), endpoint + ': ' + response.status()).toBeTruthy()
}

test.beforeAll(async ({ playwright, browser, baseURL }) => {
  const password = process.env.ADMIN_PASSWORD
  if (!password) throw new Error('Set ADMIN_PASSWORD in .env.development.local before running the local test suite.')
  api = await playwright.request.newContext({ baseURL })
  const health = await json('health')
  expect(health.status).toBe('online')
  const login = await json('admin/login', { method: 'POST', data: { email: process.env.ADMIN_EMAIL, password } })
  adminHeaders = { Authorization: 'Bearer ' + login.token }
  const verified = await json('admin/verify', { headers: adminHeaders })
  expect(verified.localDatabase, 'The API must be using the dedicated local Crazy Tours database').toBe(true)
  staffContext = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  staff = await staffContext.newPage()
  await go(staff, 'admin')
  await staff.getByLabel('Admin email address').fill(process.env.ADMIN_EMAIL || 'admin@example.org')
  await staff.getByLabel('Password', { exact: true }).fill(password)
  await saveFromPanel('Authenticate & Unlock Console', 'POST', 'admin/login')
  await expect(staff.getByRole('heading', { name: 'Executive Dashboard' })).toBeVisible()
  const packages = await json('packages')
  const destinations = await json('destinations')
  const stays = await json('stays')
  const reels = await json('reels')
  await createFixture('destinations', runId, {
    ...destinations[0], slug: runId, city: fixture.destination, image: cover, gallery: [cover],
    isTrending: false, description: 'Synthetic destination for local handoff QA.',
    customizationOptions: [], videoUrl: '', posterUrl: '',
  })
  await createFixture('packages', runId, {
    ...packages.find((pkg: { category: string }) => pkg.category === 'Couple'),
    id: runId, slug: runId, title: fixture.package, place: fixture.destination,
    destinationSlug: runId, image: cover, gallery: [cover], featured: false,
    priceNum: 18000, price: '₹18,000',
    pricingTiers: { perUnit: 'Per Couple', tiers: [{ name: 'Standard', offSeasonPrice: 18000, seasonPrice: 18000 }] },
    contactName: 'QA Specialist', contactPhone: '+91 90000 00001',
  })
  await createFixture('stays', runId, { ...stays[0], id: runId, name: fixture.stay, city: fixture.destination, image: cover, priceNum: 7000, price: '₹7,000' })
  const offer = {
    id: runId, title: fixture.offer, code: runId.toUpperCase(), image: cover,
    validTill: '2099-12-31', tag: 'QA', discountText: 'Test rate', description: 'Local QA only.', minBooking: 'Quote required',
  }
  await createFixture('offers', runId, offer)
  await createFixture('offers', runId + '-old', { ...offer, id: runId + '-old', code: offer.code + '-OLD', title: fixture.offer + ' expired', validTill: '2000-01-01' })
  await createFixture('reels', runId, { ...reels[0], id: runId, title: fixture.reel, videoUrl: video, posterUrl: cover, displayOrder: 0 })
  await staff.reload({ waitUntil: 'domcontentloaded' })
  await expect(staff.getByRole('heading', { name: 'Executive Dashboard' })).toBeVisible()
})

test.afterAll(async () => {
  const failures: unknown[] = []
  for (const clean of cleanups) {
    try { await clean() } catch (error) { failures.push(error) }
  }
  if (adminHeaders) {
    for (const [collection, name, key] of [
      ['bookings', 'customerName', 'bookingId'], ['inquiries', 'fullName', 'id'],
    ]) {
      try {
        const records = await json(collection, { headers: adminHeaders })
        for (const entry of records.filter((record: Record<string, string>) => record[name]?.includes(runId))) {
          await adminWrite('DELETE', collection + '/' + entry[key])
        }
      } catch (error) { failures.push(error) }
    }
  }
  await staffContext?.close()
  await api?.dispose()
  if (failures.length) throw new AggregateError(failures, 'Some local QA fixtures could not be removed.')
})

test('privacy: guest requests cannot read admin records', async ({ request }) => {
  for (const path of ['bookings', 'inquiries', 'stats', 'admin/offers', 'admin/verify']) {
    expect((await request.get('/api/' + path)).status()).toBe(401)
  }
  await expect((await request.post('/api/admin/login', { data: { password: 'qa-incorrect-passphrase' } })).status()).toBe(401)
})

test('admin edits a destination and the destination page updates', async ({ page }) => {
  await go(staff, 'admin/destinations/edit/' + runId)
  await staff.locator('[name="tagline"]').fill('QA mountain circuit ' + runId)
  await saveFromPanel('Save destination', 'POST', 'destinations')
  await go(page, 'destination/' + runId)
  await expect(page.getByRole('heading', { name: fixture.destination }).first()).toBeVisible()
  await expect(page.getByText('QA mountain circuit ' + runId, { exact: true }).first()).toBeVisible()
})

test('admin edits a package and customers see its content, price and contact', async ({ page }) => {
  await go(staff, 'admin/packages/edit/' + runId)
  await staff.locator('[name="title"]').fill(fixture.package + ' updated')
  await staff.locator('[name="contactPhone"]').fill('8688915489, 7989515104')
  await saveFromPanel('Save package', 'POST', 'packages')
  await go(page, 'package/' + runId)
  await expect(page.getByRole('heading', { name: fixture.package + ' updated', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'WhatsApp This Route', exact: true })).toHaveAttribute('href', /wa\.me\/918688915489/)
  await expect(page.getByRole('link', { name: 'WhatsApp +91 86889 15489', exact: true })).toHaveAttribute('href', /wa\.me\/918688915489/)
  await expect(page.getByRole('link', { name: 'WhatsApp +91 79895 15104', exact: true })).toHaveAttribute('href', /wa\.me\/917989515104/)
  const closeCallback = page.getByRole('button', { name: 'Close popup' })
  if (await closeCallback.isVisible().catch(() => false) || await closeCallback.waitFor({ state: 'visible', timeout: 1000 }).then(() => true).catch(() => false)) {
    await closeCallback.click()
  }
  await page.getByRole('button', { name: 'Book / Request Quote', exact: true }).first().click()
  await expect(page.locator('.quote-pricing')).toContainText('₹18,000')
  await expect(page.locator('.quote-pricing')).not.toContainText('₹36,000')
})

test('admin edits nightly pricing and the stay listing and quote agree', async ({ page }) => {
  await go(staff, 'admin/stays/edit/' + runId)
  await staff.locator('[name="price"]').fill('7890')
  await saveFromPanel('Save hotel', 'POST', 'stays')
  await go(page, 'stays')
  const listing = page.locator('article').filter({ has: page.getByRole('heading', { name: fixture.stay, exact: true }) })
  await expect(listing).toContainText('₹7,890')
  await listing.getByRole('button', { name: /reserve|book/i }).click()
  await expect(page.locator('.quote-pricing')).toContainText('₹7,890')
})

test('admin edits an offer and expired offers remain private', async ({ page }) => {
  await go(staff, 'admin/offers')
  const cell = staff.getByRole('heading', { name: fixture.offer, exact: true }).locator('xpath=../../..')
  await cell.getByRole('button', { name: 'Edit', exact: true }).click()
  const expiry = staff.getByPlaceholder('YYYY-MM-DD or Year-Round')
  await expiry.fill('2099-02-30')
  const [invalid] = await Promise.all([
    staff.waitForResponse((value) => new URL(value.url()).pathname === '/api/offers' && value.request().method() === 'POST'),
    staff.getByRole('button', { name: 'Save Offer', exact: true }).click(),
  ])
  expect(invalid.status()).toBe(400)
  await expect(staff.getByText(/Enter a valid expiry date/)).toBeVisible()
  await expiry.fill('2099-12-31')
  await staff.getByPlaceholder('e.g. Royal Rajasthan Early Bird').fill(fixture.offer + ' updated')
  await saveFromPanel('Save Offer', 'POST', 'offers')
  await go(page, 'offers')
  await expect(page.getByRole('heading', { name: fixture.offer + ' updated' })).toBeVisible()
  await expect(page.getByRole('heading', { name: fixture.offer + ' expired' })).toHaveCount(0)
  await expect(staff.getByRole('heading', { name: fixture.offer + ' expired' })).toBeVisible()
})

test('admin edits a reel and customers can play it', async ({ page }) => {
  await go(staff, 'admin/reels')
  await staff.locator('article').filter({ hasText: fixture.reel }).getByRole('button', { name: 'Edit / replace' }).click()
  await staff.locator('[name="title"]').fill(fixture.reel + ' updated')
  await staff.locator('[name="rating"]').fill('4.5')
  await saveFromPanel('Save reel', 'POST', 'reels')
  await go(page, '')
  await page.getByRole('button', { name: new RegExp(fixture.reel + ' updated') }).click()
  const player = page.getByRole('dialog', { name: 'Trip reel' })
  await expect(player.locator('video')).toHaveAttribute('src', video)
  await expect(player).toContainText('4.5 out of 5')
})

test('search criteria reach the quote, which staff update and customers track', async ({ page }) => {
  await go(page, '')
  await page.getByRole('textbox', { name: 'Destination', exact: true }).fill(fixture.destination)
  await page.getByLabel('Preferred departure date').fill(departure)
  await page.getByLabel('Travelers count').selectOption('Family of 4')
  await page.getByRole('button', { name: 'Search journeys' }).click()
  await expect(page.getByPlaceholder('Search destination, route, or title...')).toHaveValue(fixture.destination)
  const card = page.locator('article').filter({ hasText: fixture.package })
  await card.getByRole('button', { name: 'Book', exact: true }).click()
  await expect(page.getByLabel('Preferred departure').first()).toHaveValue(departure)
  await expect(page.getByLabel('Children count')).toHaveText('2')
  await page.getByRole('button', { name: 'Continue to contact details' }).click()
  await page.getByLabel('Full name').fill(fixture.customer)
  await page.getByLabel('Phone or WhatsApp').fill(phone)
  await page.getByRole('button', { name: 'Send quote request' }).click()
  await expect(page.getByRole('heading', { name: 'Request received' })).toBeVisible()
  bookingId = await page.locator('.quote-reference').innerText()
  await go(staff, 'admin/bookings')
  await staff.getByRole('row').filter({ hasText: bookingId }).getByRole('combobox').selectOption('Confirmed')
  await expect.poll(async () => {
    const rows = await json('bookings', { headers: adminHeaders })
    return rows.find((entry: { bookingId: string }) => entry.bookingId === bookingId)?.status
  }).toBe('Confirmed')
  await page.getByRole('button', { name: 'Track this request' }).click()
  await page.getByLabel('Phone or WhatsApp').fill(phone)
  await page.getByRole('button', { name: 'Check status' }).click()
  await expect(page.getByLabel('Current booking status')).toContainText('Confirmed')
  const lookup = await json('bookings/lookup', { method: 'POST', data: { bookingId, phone } })
  expect(lookup.booking).not.toHaveProperty('customerName')
  expect(lookup.booking).not.toHaveProperty('specialRequests')
  expect((await api.post('/api/bookings/lookup', { data: { bookingId, phone: '5550143' } })).ok()).toBeFalsy()
})

test('callback, support and trip inquiries reach the CRM and can be updated', async ({ page }) => {
  await go(page, 'contact')
  await page.getByLabel('Your Name').fill(fixture.customer + ' callback')
  await page.locator('main').getByLabel('Phone Number', { exact: false }).fill(phone)
  await page.getByLabel('Nearest Branch').selectOption({ label: 'New Delhi (Connaught Place)' })
  await page.getByLabel('What can we help you with?').fill('Synthetic callback request')
  await page.getByRole('button', { name: 'Request Callback', exact: true }).first().click()
  await expect(page.getByRole('status')).toContainText('INQ-')
  await go(page, 'help')
  await page.locator('main').getByLabel('Full name', { exact: true }).fill(fixture.customer + ' support')
  await page.getByLabel('Phone or WhatsApp').fill(phone)
  await page.getByLabel('Subject', { exact: true }).fill('Synthetic support request')
  await page.getByLabel('Message / Request Details').fill('Please check the test itinerary.')
  await page.getByRole('button', { name: 'Submit Support Ticket' }).click()
  await expect(page.getByRole('status')).toContainText('SUP-')
  await go(page, 'packages')
  await page.getByRole('button', { name: 'Trip inquiry', exact: true }).click()
  await page.getByLabel('Destination', { exact: true }).fill(fixture.destination)
  await page.getByLabel('Your full name').fill(fixture.customer + ' trip')
  await page.getByLabel('WhatsApp or phone number').fill(phone)
  await page.getByRole('button', { name: 'Request a tailored itinerary' }).click()
  await go(staff, 'admin/inquiries')
  for (const kind of ['callback', 'support', 'trip']) {
    await expect(staff.getByRole('heading', { name: fixture.customer + ' ' + kind })).toBeVisible()
  }
  const card = staff.getByRole('heading', { name: fixture.customer + ' support' }).locator('xpath=../..')
  await card.getByRole('combobox').selectOption('Contacted')
  await expect.poll(async () => {
    const rows = await json('inquiries', { headers: adminHeaders })
    return rows.find((entry: { fullName: string }) => entry.fullName === fixture.customer + ' support')?.status
  }).toBe('Contacted')
})

test('detail callbacks save the correct phone and source for staff', async ({ page }) => {
  for (const [route, number, expectedPhone] of [
    ['package/' + runId, '+1 202 555 0143', '+12025550143'],
    ['destination/' + runId, '202 555 0143', '+1 202 555 0143'],
  ]) {
    const customerName = fixture.customer + ' ' + route
    await go(page, route)
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Enter Name').fill(customerName)
    await dialog.getByLabel('Country code').selectOption('+1')
    await dialog.getByLabel('Mobile No.').fill(number)
    await dialog.getByRole('button', { name: 'Request a Callback' }).click()
    await expect(dialog.getByRole('heading', { name: 'Callback Request Received!' })).toBeVisible()
    await expect(dialog).toContainText(expectedPhone)
    const rows = await json('inquiries', { headers: adminHeaders })
    expect(rows.find((row: { fullName: string }) => row.fullName === customerName)).toMatchObject({
      phone: expectedPhone,
      sourcePage: route,
      status: 'New',
    })
  }
})

test('admin dashboard and database sync use local data', async () => {
  await go(staff, 'admin')
  await expect(staff.getByRole('heading', { name: 'Executive Dashboard' })).toBeVisible()
  await expect(staff.getByText('Recorded estimates for confirmed and completed bookings')).toBeVisible()
  await go(staff, 'admin/settings')
  await expect(staff.getByRole('heading', { name: 'Database & System Sync' })).toBeVisible()
  await expect(staff.getByText('Connected', { exact: true })).toBeVisible()
  await saveFromPanel('Refresh All Tables From Database', 'GET', 'bootstrap')
  await expect(staff.getByText('Synced the latest database records.')).toBeVisible()
})

test('staff photo, brochure and chunked reel uploads are readable by customers', async () => {
  const image = await readFile('public/favicon.png')
  const pdfName = (await readdir('public/Packages')).find((file) => file.endsWith('.pdf'))!
  const pdf = await readFile('public/Packages/' + pdfName)
  const storedIds: string[] = []
  cleanups.unshift(async () => {
    if (!storedIds.length) return
    const cleanDb = new pg.Client({
      host: '127.0.0.1', port: Number(process.env.PGPORT || 5432), database: 'crazy_tours_db',
      user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD,
    })
    await cleanDb.connect()
    try {
      await cleanDb.query('DELETE FROM catalog_images WHERE id = ANY($1::uuid[])', [storedIds])
    } finally {
      await cleanDb.end()
    }
  })
  for (const [path, mime, name, bytes] of [
    ['upload', 'image/png', 'fixture.png', image] as const,
    ['upload-pdf', 'application/pdf', 'fixture.pdf', pdf] as const,
  ]) {
    const upload = await json(path, { method: 'POST', headers: adminHeaders, multipart: { file: { name, mimeType: mime, buffer: bytes } } })
    storedIds.push(upload.url.split('/').at(-1))
    const result = await api.get(upload.url)
    expect(result.headers()['content-type']).toContain(mime)
    expect((await result.body()).equals(bytes)).toBeTruthy()
  }

  const bytes = await readFile('public' + video)
  const { id, chunkSize } = await adminWrite('POST', 'reel-videos', { type: 'video/mp4', size: bytes.length })
  cleanups.unshift(() => adminWrite('DELETE', 'reel-videos/' + id))
  for (let start = 0; start < bytes.length; start += chunkSize) {
    const response = await api.put('/api/reel-videos/' + id + '/' + start / chunkSize, {
      headers: { ...adminHeaders, 'Content-Type': 'application/octet-stream' }, data: bytes.subarray(start, start + chunkSize),
    })
    expect(response.status()).toBe(204)
  }
  const published = await adminWrite('POST', 'reel-videos/' + id + '/complete', {})
  const response = await api.get(published.url, { headers: { Range: 'bytes=' + (chunkSize - 8) + '-' + (chunkSize + 7) } })
  expect(response.status()).toBe(206)
  expect((await response.body()).equals(bytes.subarray(chunkSize - 8, chunkSize + 8))).toBeTruthy()
})

test('Storefront Studio publishes hero media, customization copy, editorial, pillars and milestones', async ({ page }) => {
  const original = await json('storefront-config')
  for (const key of ['hero', 'hero_video']) {
    if (original.sectionHeaders[key]) {
      cleanups.unshift(() => adminWrite('PUT', 'storefront/section-headers/' + key, original.sectionHeaders[key]))
    }
  }
  cleanups.unshift(
    () => adminWrite('PUT', 'storefront/specials/1', original.specials[0]),
    () => adminWrite('PUT', 'storefront/board-feature', original.boardFeature),
    () => adminWrite('PUT', 'storefront/brand-pillars', { pillars: original.brandPillars }),
    () => adminWrite('PUT', 'storefront/trust-stats', original.trustStats),
  )
  await go(staff, 'admin/storefront')

  await test.step('Hero heading and video reach the homepage', async () => {
    await staff.getByRole('button', { name: 'Hero Video & Banner', exact: true }).click()
    await staff.getByLabel('Main Brand Headline').fill('QA hero ' + runId)
    await staff.locator('select').filter({ has: staff.getByRole('option', { name: /Slow Travel Scenic Train/ }) }).selectOption({ label: 'Slow Travel Scenic Train Journey (16:9 HD)' })
    await saveFromPanel('Save Hero Banner', 'PUT', 'storefront/section-headers/hero_video')
    await go(page, '')
    await expect(page.getByRole('heading', { name: 'QA hero ' + runId })).toBeVisible()
    await expect(page.locator('.hero-window-banner video')).toHaveAttribute('src', /destination_slow_travel/)
  })

  await test.step('Customization cards and the board feature publish their edits', async () => {
    await staff.getByRole('button', { name: 'We Offer Customization (4)', exact: true }).click()
    await staff.getByLabel('Card Headline').fill('QA custom trips ' + runId)
    await staff.getByLabel('Custom Trip Travel Style Target').selectOption('Family with Kids')
    await saveFromPanel('Save Card #1', 'PUT', 'storefront/specials/1')
    await staff.getByRole('button', { name: 'Travel Boards Recommend', exact: true }).click()
    await staff.getByLabel('Editorial Headline').fill('QA board ' + runId)
    await staff.getByLabel('Explore Button Action Route').fill('destination/' + runId)
    await saveFromPanel('Save Board Feature', 'PUT', 'storefront/board-feature')
    await page.reload()
    await expect(page.getByText('QA custom trips ' + runId, { exact: true }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Explore QA custom trips ' + runId }).click()
    await expect(page.getByRole('heading', { name: /Family Packages/ })).toBeVisible()
    await go(page, '')
    await expect(page.getByRole('heading', { name: 'QA board ' + runId })).toBeVisible()
    const feature = page.locator('.board-section')
    await feature.getByRole('button', { name: original.boardFeature.actionLabel }).click()
    await expect(page.getByRole('heading', { name: fixture.destination }).first()).toBeVisible()
  })

  await test.step('Pillar changes and milestones appear on the homepage', async () => {
    await staff.getByRole('button', { name: 'Brand Value Pillars (4)', exact: true }).click()
    await staff.getByLabel('Pillar 1 headline').fill('QA pillar ' + runId)
    await saveFromPanel('Save Brand Pillars', 'PUT', 'storefront/brand-pillars')
    await staff.getByRole('button', { name: 'Trust Stats & Reviews', exact: true }).click()
    await staff.getByLabel('Milestone 1 value').fill('1234')
    await saveFromPanel('Save Milestone Stats', 'PUT', 'storefront/trust-stats')
    await go(page, '')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'QA pillar ' + runId })).toBeVisible()
    await expect(page.locator('.stats-row')).toContainText('1234')
  })
})

test('Storefront Studio changes trending, recommended and featured ordering shown to customers', async ({ page }) => {
  const destinations = await json('destinations')
  const packages = await json('packages')
  const stays = await json('stays')
  cleanups.unshift(() => adminWrite('PUT', 'storefront/curated-selection', {
    trendingDestinations: destinations.map(({ slug, isTrending, displayOrder }: any) => ({ slug, isTrending, displayOrder })),
    soulfulPackages: packages.map(({ id, featured, homeSpotlightOrder }: any) => ({ id, featured, homeSpotlightOrder })),
    featuredStays: stays.map(({ id, isHomeFeatured, homeDisplayOrder }: any) => ({ id, isHomeFeatured, homeDisplayOrder })),
  }))
  await go(staff, 'admin/storefront')

  await staff.getByRole('button', { name: 'Trending Destinations', exact: true }).click()
  const valley = staff.getByRole('heading', { name: fixture.destination }).locator('xpath=../../..')
  await valley.getByLabel('Pin to Carousel').check()
  await valley.getByRole('spinbutton').fill('0')
  await saveFromPanel('Save Trending Order', 'PUT', 'storefront/curated-selection')

  await staff.getByRole('button', { name: 'Recommended Packages (3)', exact: true }).click()
  await staff.getByLabel('Spotlight slot 1').selectOption(runId)
  await staff.getByLabel('Spotlight slot 2').selectOption(packages.find((pkg: any) => pkg.id !== runId).id)
  await staff.getByLabel('Spotlight slot 3').selectOption('')
  await saveFromPanel('Save Spotlight Trips', 'PUT', 'storefront/curated-selection')

  await staff.getByRole('button', { name: 'Boutique Hotel Stays', exact: true }).click()
  const lodge = staff.getByText(fixture.stay, { exact: true }).locator('xpath=../..')
  await lodge.getByLabel('Homepage', { exact: true }).uncheck()
  await saveFromPanel('Save Stays Curation', 'PUT', 'storefront/curated-selection')

  await go(page, '')
  await expect(page.getByRole('link', { name: 'Explore ' + fixture.destination, exact: true })).toBeVisible()
  const spotlight = page.getByRole('region', { name: 'Recommended packages' }).locator('article')
  await expect(spotlight).toHaveCount(2)
  await expect(spotlight.first()).toContainText(fixture.package)
  await expect(page.locator('.stays-section .stay-card').filter({ hasText: fixture.destination })).toHaveCount(0)
  await go(page, 'stays')
  await expect(page.getByRole('heading', { name: fixture.stay })).toBeVisible()
})

test('mobile navigation and saved trips work without covering homepage search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await go(page, '')
  await expect(page.getByRole('button', { name: 'Search journeys' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Trip inquiry', exact: true })).toBeHidden()
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'Holidays & Packages' }).click()
  const card = page.locator('article').filter({ hasText: fixture.package })
  await card.getByRole('button', { name: /save/i }).first().click()
  await page.reload()
  await expect(page.getByRole('button', { name: '1 saved trips' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('desktop and mobile customers can change the displayed currency', async ({ page }) => {
  await go(page, 'packages')
  const card = page.locator('article').filter({ hasText: fixture.package })
  await expect(card).toContainText('₹18,000')
  const picker = page.getByRole('dialog', { name: 'Display currency' })
  const desktopButton = page.getByRole('button', { name: 'Display currency (INR)', exact: true })
  await desktopButton.click()
  await expect(picker).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(picker).toBeHidden()
  await expect(desktopButton).toBeFocused()
  await desktopButton.click()
  await picker.getByRole('button', { name: /United States Dollar/ }).click()
  await expect(card).toContainText('$216')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click()
  await page.getByRole('button', { name: 'Display currency (USD)', exact: true }).click()
  await picker.getByRole('button', { name: /Indian Rupee/ }).click()
  await expect(card).toContainText('₹18,000')
})

test('public navigation and information pages render', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const route of ['destination/manali', 'destination/kasol', 'destination/shimla', 'road-trips', 'stories', 'offers', 'about', 'contact', 'help', 'manage-booking', 'terms', 'privacy']) {
    await go(page, route)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Journey unavailable' })).toHaveCount(0)
  }
  expect(errors).toEqual([])
})
