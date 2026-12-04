import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import kashmirKeralaSeed from './data/kashmir_kerala_seed.js'
import { DESTINATION_PHOTO_UPGRADES, PACKAGE_PHOTO_UPGRADES } from './data/package_photo_upgrades.js'
import { registerCatalogMedia } from './catalog_media.js'
import { registerReelMedia } from './reel_media.js'
import { fetchStorefrontConfig, registerStorefrontRoutes } from './storefront_routes.js'
import { pool } from './db.js'
import { registerAdminAuth, requireAdminAuth } from './admin_auth.js'

// ==============================================================================
// IN-MEMORY RATE LIMITING (Anti-scraping, Anti-brute force, Anti-enumeration)
// ==============================================================================
const rateLimitStores = new Map()

function createRateLimiter({ windowMs = 15 * 60 * 1000, maxRequests = 10, message, countSuccessful = true }) {
  return (req, res, next) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown'
    const key = `${req.path}:${clientIp}`
    const now = Date.now()

    let record = rateLimitStores.get(key)
    if (!record || now > record.resetTime) {
      record = { count: 0, resetTime: now + windowMs }
      rateLimitStores.set(key, record)
    }

    record.count += 1
    if (record.count > maxRequests) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: message || 'Request limit exceeded. Please wait a few moments before trying again.',
      })
    }
    if (!countSuccessful) {
      res.once('finish', () => {
        if (res.statusCode < 400 && rateLimitStores.get(key) === record) record.count -= 1
      })
    }
    next()
  }
}

// Clean up stale rate-limiter keys every 10 minutes
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of rateLimitStores.entries()) {
    if (now > v.resetTime) rateLimitStores.delete(k)
  }
}, 10 * 60 * 1000).unref()

// Specialized limiters
const lookupLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 12,
  message: 'Too many booking lookup requests. Please try again after 15 minutes.',
})

const publicSubmissionLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'Submission limit reached. Please contact our support team directly.',
})

// ==============================================================================
// PII MASKING & DATA SANITIZATION UTILITIES
// ==============================================================================
function normalizeBookingPhone(phone) {
  const digits = typeof phone === 'string' ? phone.replace(/\D/g, '') : ''
  if (typeof phone === 'string' && /^\s*(?:\+|00)/.test(phone)) {
    const international = digits.replace(/^00/, '')
    return /^[1-9]\d{7,14}$/.test(international) ? international : ''
  }
  if (digits.length === 10) return '91' + digits
  if (digits.length === 11 && digits.startsWith('0')) return '91' + digits.slice(1)
  return /^[1-9]\d{10,14}$/.test(digits) ? digits : ''
}

function sanitizeText(str) {
  if (typeof str !== 'string') return ''
  return str.replace(/<[^>]*>?/gm, '').trim()
}

const localToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
const bookingStatuses = new Set([
  'Pending',
  'Acknowledged',
  'Will Contact Soon',
  'Contacted',
  'Need Confirmation',
  'Confirmed',
  'Voucher Issued',
  'Completed',
  'Cancelled',
])
const paymentStatuses = new Set(['Unpaid', 'Deposit Paid', 'Fully Paid', 'Refunded'])
const inquiryStatuses = new Set([
  'New',
  'Acknowledged',
  'Will Contact Soon',
  'Contacted',
  'Need Confirmation',
  'Quoted',
  'Converted',
  'Closed',
])
const callStatuses = new Set([
  'Not Called',
  'Call Attempted',
  'Spoke — Need Confirmation',
  'Call Done — Confirmed',
  'WhatsApp Only',
])

const app = express()

app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use('/uploads', express.static(fileURLToPath(new URL('../public/uploads', import.meta.url))))

// Normalize Vercel serverless function paths so /destinations maps to /api/destinations
app.use((req, res, next) => {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = '/api' + (req.url.startsWith('/') ? req.url : '/' + req.url)
  }
  next()
})

registerCatalogMedia(app, pool, requireAdminAuth)
registerReelMedia(app, pool, requireAdminAuth)
registerStorefrontRoutes(app, pool, requireAdminAuth)

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ status: 'online' })
  } catch (err) {
    console.error('Database health check failed:', err.code)
    res.status(503).json({ status: 'unavailable' })
  }
})

// ========================================================
// ADMIN AUTHENTICATION (Air-tight Session Management)
// ========================================================
registerAdminAuth(app)

app.get('/api/admin/verify', requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    authenticated: true,
    localDatabase: !process.env.DATABASE_URL &&
      ['localhost', '127.0.0.1'].includes(process.env.PGHOST || 'localhost') &&
      (process.env.PGDATABASE || 'crazy_tours_db') === 'crazy_tours_db',
    user: req.adminUser,
  })
})

// ========================================================
// TRAVELER SELF-SERVICE PRIVACY-SAFE BOOKING LOOKUP
// ========================================================
app.post('/api/bookings/lookup', lookupLimiter, async (req, res) => {
  try {
    const { bookingId, phone } = req.body || {}
    if (!bookingId || !phone) {
      return res.status(400).json({
        error: 'Missing Parameters',
        message: 'Both Booking Reference ID and registered Phone number are required.',
      })
    }

    const cleanInputId = String(bookingId).trim().toUpperCase()
    const cleanInputPhone = normalizeBookingPhone(phone)

    if (!cleanInputPhone) {
      return res.status(400).json({
        error: 'Invalid Phone Number',
        message: 'Enter the full registered phone number, including the country code for numbers outside India.',
      })
    }

    const { rows } = await pool.query(
      'SELECT * FROM bookings WHERE UPPER(booking_id) = $1 LIMIT 1',
      [cleanInputId]
    )

    if (rows.length > 0) {
      const booking = rows[0]
      if (normalizeBookingPhone(booking.customer_phone) !== cleanInputPhone) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'No matching reservation found for the provided Booking Reference and Phone number.',
        })
      }

      res.set('Cache-Control', 'no-store')
      return res.json({
        success: true,
        booking: {
          recordType: 'booking',
          bookingId: booking.booking_id,
          packageId: booking.package_id || undefined,
          packageName: booking.package_name,
          travelDate: booking.travel_date,
          adults: booking.adults,
          children: booking.children,
          hotelType: booking.hotel_type,
          totalPrice: booking.total_price ?? 0,
          status: booking.status,
          callStatus: booking.call_status || 'Not Called',
          adminNotes: booking.admin_notes || '',
          paymentStatus: booking.payment_status,
          submittedAt: booking.submitted_at,
          statusUpdatedAt: booking.status_updated_at || booking.submitted_at,
        },
      })
    }

    // Fallback: check custom trip inquiries (INQ-... / SUP-...)
    const inqRes = await pool.query(
      'SELECT * FROM inquiries WHERE UPPER(id) = $1 LIMIT 1',
      [cleanInputId]
    )

    if (inqRes.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No matching booking or inquiry found for that Reference ID and Phone number.',
      })
    }

    const inq = inqRes.rows[0]
    if (normalizeBookingPhone(inq.phone) !== cleanInputPhone) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No matching booking or inquiry found for that Reference ID and Phone number.',
      })
    }

    res.set('Cache-Control', 'no-store')
    return res.json({
      success: true,
      booking: {
        recordType: 'inquiry',
        bookingId: inq.id,
        packageName: inq.travel_details?.sourceTitle || inq.preferred_destination || 'Custom Trip Inquiry',
        travelDate: inq.travel_month || 'Flexible',
        adults: 0,
        children: 0,
        travelersCount: inq.travelers_count || '',
        hotelType: 'Flexible',
        totalPrice: inq.quoted_price ?? 0,
        status: inq.status,
        callStatus: inq.call_status || 'Not Called',
        adminNotes: inq.admin_notes || '',
        paymentStatus: 'Unpaid',
        submittedAt: inq.created_at,
        statusUpdatedAt: inq.status_updated_at || inq.created_at,
      },
    })
  } catch (err) {
    console.error('Error during secure booking lookup:', err)
    res.status(500).json({ error: 'Internal Server Error' })
  }
})

// ========================================================
// 1. DESTINATIONS (Rajasthan Fort Window & Catalog)
// ========================================================
function parseJsonField(value, fallback) {
  if (value == null) return fallback
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

let destinationsSchemaReady
const ensureDestinationsSchema = () => {
  destinationsSchemaReady ??= pool
    .query(`
      ALTER TABLE destinations
        ADD COLUMN IF NOT EXISTS adventure_enabled BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS customization_options JSONB DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS video_url TEXT,
        ADD COLUMN IF NOT EXISTS poster_url TEXT
    `)
    .catch((error) => {
      destinationsSchemaReady = undefined
      throw error
    })
  return destinationsSchemaReady
}

function normalizeCustomizationOptions(options) {
  if (!Array.isArray(options)) return []
  return options
    .filter((item) => item && typeof item === 'object' && item.id && item.name)
    .map((item) => ({
      id: String(item.id).trim(),
      name: String(item.name).trim(),
      ...(item.subtitle ? { subtitle: String(item.subtitle) } : {}),
      extraDays: Number(item.extraDays) || 0,
      extraNights: Number(item.extraNights) || 0,
      ...(item.priceDelta != null ? { priceDelta: Number(item.priceDelta) || 0 } : {}),
      highlights: Array.isArray(item.highlights) ? item.highlights.map(String) : [],
      ...(Array.isArray(item.allowedDurations) ? { allowedDurations: item.allowedDurations.map(String) } : {}),
      ...(item.image ? { image: String(item.image) } : {}),
      ...(Array.isArray(item.gallery) && item.gallery.length ? { gallery: item.gallery.map(String).filter(Boolean) } : {}),
      ...(item.googleMapsUrl ? { googleMapsUrl: String(item.googleMapsUrl) } : {}),
      ...(item.destinationSlug ? { destinationSlug: String(item.destinationSlug) } : {}),
    }))
}

let kashmirKeralaSeedReady
const ensureKashmirKeralaCatalog = () => {
  kashmirKeralaSeedReady ??= (async () => {
    await ensureDestinationsSchema()
    await ensurePackagesSchema()
    const checkRes = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM destinations WHERE slug IN ('kashmir', 'kerala')"
    )
    if ((checkRes.rows[0]?.cnt ?? 0) >= 2) return

    const seed = kashmirKeralaSeed
    if (!seed) return

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      for (const d of seed.destinations || []) {
        await client.query(
          `INSERT INTO destinations (
            slug, city, country, state, region, price, price_num, image, season, duration, tagline, description,
            highlights, gallery, best_time_to_visit, ideal_for, is_trending, adventure_enabled, customization_options, display_order,
            nearest_airport, nearest_railway, recommended_stay_days, peak_season, avg_temp,
            permit_required, clothing_advice, cultural_notes, must_try_food, key_attractions, network_coverage
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
            $13, $14, $15, $16, $17, $18, $19, $20,
            $21, $22, $23, $24, $25,
            $26, $27, $28, $29, $30, $31
          )
          ON CONFLICT (slug) DO NOTHING`,
          [
            d.slug,
            d.city,
            d.country,
            d.state,
            d.region || '',
            d.price,
            d.priceNum,
            d.image,
            d.season,
            d.duration,
            d.tagline,
            d.description,
            JSON.stringify(d.highlights || []),
            JSON.stringify(d.gallery || []),
            d.bestTimeToVisit,
            d.idealFor,
            Boolean(d.isTrending),
            Boolean(d.adventureEnabled),
            JSON.stringify(d.customizationOptions || []),
            d.displayOrder ?? 10,
            d.nearestAirport || '',
            d.nearestRailway || '',
            d.recommendedStayDays || '',
            d.peakSeason || '',
            d.avgTemp || '',
            Boolean(d.permitRequired),
            d.clothingAdvice || '',
            d.culturalNotes || '',
            JSON.stringify(d.mustTryFood || []),
            JSON.stringify(d.keyAttractions || []),
            d.networkCoverage || '',
          ]
        )
      }

      for (const p of seed.packages || []) {
        await client.query(
          `INSERT INTO packages (
            id, slug, title, place, state, duration, days_count, nights_count,
            category, traveller_group, destination_slug, route_summary, summary, brochure_pdf_url,
            pricing_tiers, things_to_carry, cancellation_policy,
            price, price_num, original_price, discount,
            rating, review_count, image, gallery, overview,
            highlights, inclusions, exclusions, itinerary, theme, featured,
            home_spotlight_order, contact_name, contact_phone
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11, $12, $13, $14,
            $15, $16, $17,
            $18, $19, $20, $21,
            $22, $23, $24, $25, $26,
            $27, $28, $29, $30, $31, $32,
            $33, $34, $35
          )
          ON CONFLICT (id) DO NOTHING`,
          [
            p.id,
            p.slug,
            p.title,
            p.place,
            p.state,
            p.duration,
            p.daysCount,
            p.nightsCount,
            p.category,
            p.travellerGroup,
            p.destinationSlug,
            p.routeSummary,
            p.summary,
            p.brochurePdfUrl,
            JSON.stringify(p.pricingTiers || null),
            JSON.stringify(p.thingsToCarry || []),
            JSON.stringify(p.cancellationPolicy || []),
            p.price,
            p.priceNum,
            p.originalPrice,
            p.discount,
            p.rating,
            p.reviewCount,
            p.image,
            JSON.stringify(p.gallery || []),
            p.overview,
            JSON.stringify(p.highlights || []),
            JSON.stringify(p.inclusions || []),
            JSON.stringify(p.exclusions || []),
            JSON.stringify(p.itinerary || []),
            p.theme,
            Boolean(p.featured),
            p.homeSpotlightOrder ?? 0,
            p.contactName || null,
            p.contactPhone || null,
          ]
        )
      }
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      throw err
    } finally {
      client.release()
    }
  })().catch((error) => {
    kashmirKeralaSeedReady = undefined
    throw error
  })
  return kashmirKeralaSeedReady
}

let destinationPhotosUpgradeReady
const ensureDestinationPhotosUpgraded = () => {
  destinationPhotosUpgradeReady ??= (async () => {
    await ensureDestinationsSchema()
    for (const [slug, { image, gallery }] of Object.entries(DESTINATION_PHOTO_UPGRADES)) {
      await pool.query(
        `UPDATE destinations
         SET image = $2, gallery = $3::jsonb
         WHERE slug = $1
           AND image NOT LIKE '/api/media/%'
           AND (image NOT LIKE '/catalog-photos/High_quality/%' OR (slug = 'manali' AND image = '/catalog-photos/High_quality/Manali/1.avif'))`,
        [slug, image, JSON.stringify(gallery)]
      )
    }
    await pool.query(
      `UPDATE destinations
       SET video_url = ''
       WHERE video_url IN ('/Video/optimized/destination_kinnaur.mp4', '/Video/optimized/destination_kerala_backwaters.mp4')`
    )
  })().catch((err) => {
    destinationPhotosUpgradeReady = undefined
    console.error('Destination photo upgrade failed:', err.message)
  })
  return destinationPhotosUpgradeReady
}

const DEFAULT_DESTINATION_DISPLAY_ORDER = {
  manali: 1,
  kashmir: 2,
  kerala: 3,
  shimla: 4,
  kasol: 5,
  agra: 6,
  delhi: 7,
}

async function fetchPublicDestinations() {
  await ensureDestinationsSchema().catch(() => {})
  await ensureKashmirKeralaCatalog().catch((err) => console.error('Kashmir/Kerala seed failed:', err.message))
  await ensureDestinationPhotosUpgraded().catch(() => {})
  const { rows } = await pool.query(
    'SELECT * FROM destinations ORDER BY CASE WHEN display_order > 0 THEN display_order ELSE 999 END ASC, city ASC'
  )
  return rows.map((r) => ({
    slug: r.slug,
    city: r.city,
    country: r.country,
    state: r.state,
    region: r.region || '',
    price: r.price,
    priceNum: r.price_num,
    image: r.image,
    season: r.season,
    duration: r.duration,
    tagline: r.tagline,
    videoUrl: r.video_url || '',
    posterUrl: r.poster_url || '',
    description: r.description,
    highlights: parseJsonField(r.highlights, []),
    gallery: parseJsonField(r.gallery, []),
    bestTimeToVisit: r.best_time_to_visit,
    idealFor: r.ideal_for,
    isTrending: r.is_trending,
    adventureEnabled: Boolean(r.adventure_enabled),
    customizationOptions: normalizeCustomizationOptions(parseJsonField(r.customization_options, [])),
    displayOrder: r.display_order,
    // Google Ratings & Verified Social Proof (100% Free)
    googleRating: r.google_rating == null ? undefined : Number(r.google_rating),
    googleReviewsCount: r.google_reviews_count ?? undefined,
    googleMapsUrl: r.google_maps_url ?? undefined,
    // Tourism Dimensions & Logistics
    nearestAirport: r.nearest_airport || '',
    nearestRailway: r.nearest_railway || '',
    recommendedStayDays: r.recommended_stay_days || '',
    peakSeason: r.peak_season || r.season || '',
    avgTemp: r.avg_temp || '',
    permitRequired: r.permit_required || false,
    permitDetails: r.permit_details || '',
    clothingAdvice: r.clothing_advice || '',
    culturalNotes: r.cultural_notes || '',
    mustTryFood: parseJsonField(r.must_try_food, []),
    keyAttractions: parseJsonField(r.key_attractions, []),
    networkCoverage: r.network_coverage || '',
  }))
}

app.get('/api/destinations', async (req, res) => {
  try {
    res.json(await fetchPublicDestinations())
  } catch (err) {
    console.error('Error fetching destinations:', err)
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/destinations', requireAdminAuth, async (req, res) => {
  try {
    const d = req.body || {}
    const highlights = JSON.stringify(d.highlights || [])
    const gallery = JSON.stringify(d.gallery || [])
    const mustTryFood = JSON.stringify(d.mustTryFood || [])
    const keyAttractions = JSON.stringify(d.keyAttractions || [])
    const customizationOptions = JSON.stringify(normalizeCustomizationOptions(d.customizationOptions))
    const slug = d.slug || d.city.toLowerCase().replace(/\s+/g, '-')
    const priceNum = Number(d.priceNum) || 0

    const save = () =>
      pool.query(
        `INSERT INTO destinations (
          slug, city, country, state, region, price, price_num, image, season, duration, tagline, video_url, poster_url, description,
          highlights, gallery, best_time_to_visit, ideal_for, is_trending, adventure_enabled, customization_options, display_order,
          google_rating, google_reviews_count, google_maps_url,
          nearest_airport, nearest_railway, recommended_stay_days, peak_season, avg_temp,
          permit_required, permit_details, clothing_advice, cultural_notes,
          must_try_food, key_attractions, network_coverage
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
          $15, $16, $17, $18, $19, $20, $21, $22,
          $23, $24, $25,
          $26, $27, $28, $29, $30,
          $31, $32, $33, $34,
          $35, $36, $37
        )
        ON CONFLICT (slug) DO UPDATE SET
          city = EXCLUDED.city,
          country = EXCLUDED.country,
          state = EXCLUDED.state,
          region = EXCLUDED.region,
          price = EXCLUDED.price,
          price_num = EXCLUDED.price_num,
          image = EXCLUDED.image,
          season = EXCLUDED.season,
          duration = EXCLUDED.duration,
          tagline = EXCLUDED.tagline,
          video_url = EXCLUDED.video_url,
          poster_url = EXCLUDED.poster_url,
          description = EXCLUDED.description,
          highlights = EXCLUDED.highlights,
          gallery = EXCLUDED.gallery,
          best_time_to_visit = EXCLUDED.best_time_to_visit,
          ideal_for = EXCLUDED.ideal_for,
          is_trending = EXCLUDED.is_trending,
          adventure_enabled = EXCLUDED.adventure_enabled,
          customization_options = EXCLUDED.customization_options,
          display_order = EXCLUDED.display_order,
          google_rating = EXCLUDED.google_rating,
          google_reviews_count = EXCLUDED.google_reviews_count,
          google_maps_url = EXCLUDED.google_maps_url,
          nearest_airport = EXCLUDED.nearest_airport,
          nearest_railway = EXCLUDED.nearest_railway,
          recommended_stay_days = EXCLUDED.recommended_stay_days,
          peak_season = EXCLUDED.peak_season,
          avg_temp = EXCLUDED.avg_temp,
          permit_required = EXCLUDED.permit_required,
          permit_details = EXCLUDED.permit_details,
          clothing_advice = EXCLUDED.clothing_advice,
          cultural_notes = EXCLUDED.cultural_notes,
          must_try_food = EXCLUDED.must_try_food,
          key_attractions = EXCLUDED.key_attractions,
          network_coverage = EXCLUDED.network_coverage`,
        [
          slug, d.city, d.country, d.state, d.region || '',
          d.price || `₹${priceNum.toLocaleString('en-IN')}`, priceNum, d.image, d.season || '',
          d.duration || '', d.tagline || '', d.videoUrl || '', d.posterUrl || '', d.description || '',
          highlights, gallery, d.bestTimeToVisit || '', d.idealFor || '',
          d.isTrending ?? true, Boolean(d.adventureEnabled), customizationOptions, Number(d.displayOrder) || DEFAULT_DESTINATION_DISPLAY_ORDER[slug.toLowerCase()] || 0,
          d.googleRating ?? null, d.googleReviewsCount ?? null, d.googleMapsUrl || null,
          d.nearestAirport || '', d.nearestRailway || '', d.recommendedStayDays || '',
          d.peakSeason || d.season || '', d.avgTemp || '',
          d.permitRequired ?? false, d.permitDetails || '', d.clothingAdvice || '', d.culturalNotes || '',
          mustTryFood, keyAttractions, d.networkCoverage || ''
        ]
      )

    try {
      await save()
    } catch (error) {
      if (error.code !== '42703') throw error
      destinationsSchemaReady = undefined
      await ensureDestinationsSchema()
      await save()
    }
    await ensureAddonsSchema().catch(() => {})
    await syncAddonsFromStops(normalizeCustomizationOptions(d.customizationOptions), slug).catch(() => {})
    res.json({ success: true, slug })
  } catch (err) {
    console.error('Error saving destination:', err)
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/destinations/:slug', requireAdminAuth, async (req, res) => {
  try {
    const { slug } = req.params
    await pool.query('DELETE FROM destinations WHERE slug = $1', [slug])
    res.json({ success: true, deleted: slug })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 2. TOUR PACKAGES & ITINERARIES
// ========================================================
let packagesSchemaReady
const ensurePackagesSchema = () => {
  packagesSchemaReady ??= pool
    .query(`
      ALTER TABLE packages
        ADD COLUMN IF NOT EXISTS slug VARCHAR(120),
        ADD COLUMN IF NOT EXISTS category VARCHAR(60),
        ADD COLUMN IF NOT EXISTS traveller_group VARCHAR(60),
        ADD COLUMN IF NOT EXISTS destination_slug VARCHAR(120),
        ADD COLUMN IF NOT EXISTS nights_count INTEGER,
        ADD COLUMN IF NOT EXISTS route_summary TEXT,
        ADD COLUMN IF NOT EXISTS summary TEXT,
        ADD COLUMN IF NOT EXISTS brochure_pdf_url TEXT,
        ADD COLUMN IF NOT EXISTS pricing_tiers JSONB,
        ADD COLUMN IF NOT EXISTS things_to_carry JSONB DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS cancellation_policy JSONB DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS contact_name TEXT,
        ADD COLUMN IF NOT EXISTS contact_phone TEXT,
        ADD COLUMN IF NOT EXISTS customization_options JSONB DEFAULT '[]'::jsonb
    `)
    .catch((error) => {
      packagesSchemaReady = undefined
      throw error
    })
  return packagesSchemaReady
}

let packagePhotosUpgradeReady
const ensurePackagePhotosUpgraded = () => {
  packagePhotosUpgradeReady ??= (async () => {
    await ensurePackagesSchema()
    for (const [id, { image, gallery }] of Object.entries(PACKAGE_PHOTO_UPGRADES)) {
      await pool.query(
        `UPDATE packages
         SET image = $2, gallery = $3::jsonb
         WHERE id = $1
           AND image NOT LIKE '/api/media/%'
           AND image NOT LIKE '/catalog-photos/High_quality/%'`,
        [id, image, JSON.stringify(gallery)]
      )
    }
  })().catch((err) => {
    packagePhotosUpgradeReady = undefined
    console.error('Package photo upgrade failed:', err.message)
  })
  return packagePhotosUpgradeReady
}

function parseGuestFilterCount(rawGuests) {
  if (rawGuests === undefined || rawGuests === null || rawGuests === '') return null
  const text = String(rawGuests).trim()
  if (!text || /^all$/i.test(text)) return null
  if (/12\+/.test(text)) return 13
  const num = Number.parseInt(text.replace(/[^\d]/g, ''), 10)
  return Number.isFinite(num) && num > 0 ? num : null
}

function mapPackageRow(r) {
  return {
    id: r.id,
    slug: r.slug ?? undefined,
    title: r.title,
    place: r.place,
    travellerGroup: r.traveller_group ?? undefined,
    state: r.state,
    duration: r.duration,
    daysCount: r.days_count,
    nightsCount: r.nights_count ?? (typeof r.days_count === 'number' && r.days_count > 0 ? r.days_count - 1 : undefined),
    category: r.category ?? undefined,
    destinationSlug: r.destination_slug ?? undefined,
    routeSummary: r.route_summary ?? undefined,
    summary: r.summary ?? undefined,
    brochurePdfUrl: r.brochure_pdf_url ?? undefined,
    pricingTiers: parseJsonField(r.pricing_tiers, undefined),
    thingsToCarry: parseJsonField(r.things_to_carry, []),
    cancellationPolicy: parseJsonField(r.cancellation_policy, []),
    price: r.price,
    priceNum: r.price_num,
    originalPrice: r.original_price,
    discount: r.discount,
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    image: r.image,
    gallery: parseJsonField(r.gallery, []),
    overview: r.overview,
    highlights: parseJsonField(r.highlights, []),
    inclusions: parseJsonField(r.inclusions, []),
    exclusions: parseJsonField(r.exclusions, []),
    itinerary: parseJsonField(r.itinerary, []),
    theme: r.theme,
    featured: r.featured,
    homeSpotlightOrder: r.home_spotlight_order ?? 0,
    googleRating: r.google_rating == null ? undefined : Number(r.google_rating),
    googleReviewsCount: r.google_reviews_count ?? undefined,
    googleMapsUrl: r.google_maps_url ?? undefined,
    contactName: r.contact_name ?? undefined,
    contactPhone: r.contact_phone ?? undefined,
    customizationOptions: normalizeCustomizationOptions(parseJsonField(r.customization_options, [])),
  }
}

async function fetchPublicPackages(filters = {}) {
  await ensurePackagesSchema().catch(() => {})
  await ensureKashmirKeralaCatalog().catch((err) => console.error('Kashmir/Kerala seed failed:', err.message))
  await ensurePackagePhotosUpgraded().catch(() => {})

  const conditions = []
  const params = []

  const destination = typeof filters.destination === 'string' ? filters.destination.trim() : ''
  if (destination && !/^all/i.test(destination)) {
    params.push(`%${destination}%`)
    const idx = params.length
    conditions.push(
      `(destination_slug ILIKE $${idx} OR place ILIKE $${idx} OR state ILIKE $${idx} OR route_summary ILIKE $${idx} OR title ILIKE $${idx})`,
    )
  }

  const category = typeof filters.category === 'string' ? filters.category.trim() : ''
  if (category && !/^all$/i.test(category)) {
    params.push(category)
    conditions.push(`LOWER(COALESCE(category, '')) = LOWER($${params.length})`)
  }

  const duration = typeof filters.duration === 'string' ? filters.duration.trim().toLowerCase() : ''
  if (duration === 'short') {
    conditions.push('days_count <= 5')
  } else if (duration === 'medium') {
    conditions.push('days_count >= 6 AND days_count <= 7')
  } else if (duration === 'long') {
    conditions.push('days_count >= 8')
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const { rows } = await pool.query(
    `SELECT * FROM packages ${whereClause} ORDER BY COALESCE(days_count, 99) ASC, COALESCE(nights_count, 99) ASC, COALESCE(price_num, 0) ASC, created_at DESC`,
    params,
  )

  let mapped = rows.map(mapPackageRow)

  const guestCount = parseGuestFilterCount(filters.guests ?? filters.adults)
  if (guestCount !== null) {
    mapped = mapped.filter((pkg) => {
      const cat = (pkg.category || '').toLowerCase()
      const perUnit = (pkg.pricingTiers?.perUnit || '').toLowerCase()
      const minPax = Number(pkg.pricingTiers?.minPax || 0)
      const isCouplePkg = cat === 'couple' || perUnit === 'per couple'
      if (guestCount <= 2) {
        return isCouplePkg || (minPax > 0 && minPax <= 2) || (!minPax && cat !== 'bachelors')
      }
      if (isCouplePkg) return false
      if (guestCount === 4) {
        return minPax === 0 || minPax <= 4 || cat === 'family'
      }
      return true
    })
  }

  return mapped
}

app.get('/api/packages', async (req, res) => {
  try {
    const packages = await fetchPublicPackages({
      destination: req.query.destination,
      guests: req.query.guests ?? req.query.adults,
      category: req.query.category,
      duration: req.query.duration,
    })
    res.json(packages)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/packages', requireAdminAuth, async (req, res) => {
  try {
    const p = req.body || {}
    const id = p.id || `pkg-${Date.now()}`
    const slug = p.slug || id
    const daysCount = Number(p.daysCount) || 5
    const nightsCount = p.nightsCount != null ? Number(p.nightsCount) : Math.max(0, daysCount - 1)
    const priceNum = Number(p.priceNum) || 0
    const highlights = JSON.stringify(p.highlights || [])
    const inclusions = JSON.stringify(p.inclusions || [])
    const exclusions = JSON.stringify(p.exclusions || [])
    const itinerary = JSON.stringify(p.itinerary || [])
    const gallery = JSON.stringify(p.gallery || [])
    const pricingTiers = p.pricingTiers ? JSON.stringify(p.pricingTiers) : null
    const thingsToCarry = JSON.stringify(p.thingsToCarry || [])
    const cancellationPolicy = JSON.stringify(p.cancellationPolicy || [])
    const theme =
      p.theme ||
      (p.category === 'Couple'
        ? 'Honeymoon'
        : p.category === 'Family'
          ? 'Family'
          : p.category === 'Adventure'
            ? 'Adventure'
            : 'Scenic')

    const derivedTravellerGroup =
      p.travellerGroup ||
      (p.category === 'Couple'
        ? 'Couples'
        : p.category === 'Family'
          ? 'Families'
          : p.category === 'Bachelors'
            ? 'Friends & bachelors'
            : null)

    const contactName = typeof p.contactName === 'string' && p.contactName.trim() ? p.contactName.trim().slice(0, 120) : null
    const contactPhone = typeof p.contactPhone === 'string' && p.contactPhone.trim() ? p.contactPhone.replace(/[^\d+\-\s(),]/g, '').trim().slice(0, 120) || null : null
    const customizationOptions = JSON.stringify(normalizeCustomizationOptions(p.customizationOptions))

    const save = () =>
      pool.query(
        `INSERT INTO packages (
          id, slug, title, place, state, duration, days_count, nights_count,
          category, destination_slug, traveller_group, route_summary, summary, brochure_pdf_url,
          pricing_tiers, things_to_carry, cancellation_policy,
          price, price_num, original_price, discount,
          rating, review_count, image, overview, highlights, inclusions, exclusions, itinerary,
          theme, featured, google_rating, google_reviews_count, google_maps_url, gallery,
          contact_name, contact_phone, customization_options
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14,
          $15, $16, $17,
          $18, $19, $20, $21,
          $22, $23, $24, $25, $26, $27, $28, $29,
          $30, $31, $32, $33, $34, $35,
          $36, $37, $38
        )
        ON CONFLICT (id) DO UPDATE SET
          slug = EXCLUDED.slug,
          title = EXCLUDED.title,
          place = EXCLUDED.place,
          state = EXCLUDED.state,
          duration = EXCLUDED.duration,
          days_count = EXCLUDED.days_count,
          nights_count = EXCLUDED.nights_count,
          category = EXCLUDED.category,
          destination_slug = EXCLUDED.destination_slug,
          traveller_group = EXCLUDED.traveller_group,
          route_summary = EXCLUDED.route_summary,
          summary = EXCLUDED.summary,
          brochure_pdf_url = EXCLUDED.brochure_pdf_url,
          pricing_tiers = EXCLUDED.pricing_tiers,
          things_to_carry = EXCLUDED.things_to_carry,
          cancellation_policy = EXCLUDED.cancellation_policy,
          price = EXCLUDED.price,
          price_num = EXCLUDED.price_num,
          original_price = EXCLUDED.original_price,
          discount = EXCLUDED.discount,
          rating = EXCLUDED.rating,
          review_count = EXCLUDED.review_count,
          image = EXCLUDED.image,
          overview = EXCLUDED.overview,
          highlights = EXCLUDED.highlights,
          inclusions = EXCLUDED.inclusions,
          exclusions = EXCLUDED.exclusions,
          itinerary = EXCLUDED.itinerary,
          theme = EXCLUDED.theme,
          featured = EXCLUDED.featured,
          google_rating = EXCLUDED.google_rating,
          google_reviews_count = EXCLUDED.google_reviews_count,
          google_maps_url = EXCLUDED.google_maps_url,
          gallery = EXCLUDED.gallery,
          contact_name = EXCLUDED.contact_name,
          contact_phone = EXCLUDED.contact_phone,
          customization_options = EXCLUDED.customization_options`,
        [
          id, slug, p.title, p.place, p.state, p.duration || `${daysCount}D/${nightsCount}N`, daysCount, nightsCount,
          p.category || null, p.destinationSlug || null, derivedTravellerGroup, p.routeSummary || null, p.summary || null, p.brochurePdfUrl || null,
          pricingTiers, thingsToCarry, cancellationPolicy,
          p.price || `₹${priceNum.toLocaleString('en-IN')}`, priceNum, p.originalPrice || '', p.discount || '',
          p.rating ?? 0, p.reviewCount ?? 0, p.image, p.overview || p.summary || '',
          highlights, inclusions, exclusions, itinerary,
          theme, p.featured ?? false,
          p.googleRating ?? null, p.googleReviewsCount ?? null, p.googleMapsUrl || null, gallery,
          contactName, contactPhone, customizationOptions
        ]
      )

    try {
      await save()
    } catch (error) {
      if (error.code !== '42703') throw error
      packagesSchemaReady = undefined
      await ensurePackagesSchema()
      await save()
    }
    await ensureAddonsSchema().catch(() => {})
    await syncAddonsFromStops(normalizeCustomizationOptions(p.customizationOptions), p.destinationSlug || null).catch(() => {})
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/packages/:id', requireAdminAuth, async (req, res) => {
  try {
    const { id } = req.params
    await pool.query('DELETE FROM packages WHERE id = $1', [id])
    res.json({ success: true, deleted: id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 3. BOOKINGS & OPERATIONS (PII RESTRICTED TO ADMIN)
// ========================================================
let bookingsAuditSchema
const ensureBookingsAuditSchema = () => {
  bookingsAuditSchema ??= pool
    .query(`
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS package_id VARCHAR(120);
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS call_status VARCHAR(60) DEFAULT 'Not Called';
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_notes TEXT DEFAULT '';
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW();
    `)
    .catch((error) => {
      bookingsAuditSchema = undefined
      throw error
    })
  return bookingsAuditSchema
}

app.get('/api/bookings', requireAdminAuth, async (req, res) => {
  try {
    await ensureBookingsAuditSchema().catch(() => {})
    const { rows } = await pool.query('SELECT * FROM bookings ORDER BY submitted_at DESC')
    const formatted = rows.map((r) => ({
      bookingId: r.booking_id,
      packageId: r.package_id || undefined,
      packageName: r.package_name,
      travelDate: r.travel_date,
      adults: r.adults,
      children: r.children,
      hotelType: r.hotel_type,
      customerName: r.customer_name,
      customerEmail: r.customer_email,
      customerPhone: r.customer_phone,
      specialRequests: r.special_requests,
      totalPrice: r.total_price,
      status: r.status,
      paymentStatus: r.payment_status,
      callStatus: r.call_status || 'Not Called',
      adminNotes: r.admin_notes || '',
      statusUpdatedAt: r.status_updated_at || r.submitted_at,
      submittedAt: r.submitted_at,
    }))
    res.json(formatted)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Public booking submission with rate-limiting and sanitization
app.post('/api/bookings', publicSubmissionLimiter, async (req, res) => {
  try {
    await ensureBookingsAuditSchema().catch(() => {})
    const b = req.body || {}
    const bookingId = sanitizeText(b.bookingId).toUpperCase() || `CT-${crypto.randomUUID().slice(0, 13).replace('-', '').toUpperCase()}`
    const packageId = typeof b.packageId === 'string' ? sanitizeText(b.packageId).slice(0, 120) : ''
    const customerName = sanitizeText(b.customerName)
    const customerEmail = sanitizeText(b.customerEmail)
    const customerPhone = sanitizeText(b.customerPhone)
    const specialRequests = sanitizeText(b.specialRequests)
    const packageName = sanitizeText(b.packageName)
    const travelDate = sanitizeText(b.travelDate)
    const hotelType = sanitizeText(b.hotelType) || 'Standard'
    const totalPrice = b.totalPrice ?? 0
    const adults = b.adults ?? 1
    const children = b.children ?? 0

    if (!customerName || !normalizeBookingPhone(customerPhone) || !packageName) {
      return res.status(400).json({ error: 'Enter a name, a valid full phone number, and the journey you want to book.' })
    }
    if (!/^[A-Z0-9-]{1,60}$/.test(bookingId) || packageName.length > 255 ||
        customerName.length > 255 || customerEmail.length > 255 || customerPhone.length > 60 ||
        specialRequests.length > 1500 || !['Standard', 'Deluxe', 'Luxury 5-Star', 'Flexible'].includes(hotelType)) {
      return res.status(400).json({ error: 'Some booking details are invalid or too long.' })
    }
    if (!Number.isInteger(adults) || adults < 1 || adults > 99 || !Number.isInteger(children) || children < 0 || children > 99 ||
        !Number.isInteger(totalPrice) || totalPrice < 0 || totalPrice > 2_147_483_647 ||
        (travelDate && (!isTravelDate(travelDate) || travelDate < localToday()))) {
      return res.status(400).json({ error: 'Check the travel date, price estimate, and traveller counts.' })
    }

    const resolvedPackageId = packageId
      ? (await pool.query('SELECT id FROM packages WHERE id = $1 LIMIT 1', [packageId])).rows[0]?.id || null
      : null

    const details = [
      bookingId, resolvedPackageId, packageName, travelDate, adults, children,
      hotelType, customerName, customerEmail, customerPhone, specialRequests, totalPrice,
    ]
    const inserted = await pool.query(
      `INSERT INTO bookings (booking_id, package_id, package_name, travel_date, adults, children, hotel_type, customer_name, customer_email, customer_phone, special_requests, total_price, status, payment_status, call_status, status_updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Pending', 'Unpaid', 'Not Called', NOW())
       ON CONFLICT (booking_id) DO NOTHING RETURNING booking_id`,
      details,
    )
    if (!inserted.rows.length) {
      const previous = await pool.query(
        `SELECT booking_id FROM bookings
         WHERE booking_id = $1 AND package_name = $2 AND travel_date = $3 AND adults = $4
         AND children = $5 AND hotel_type = $6 AND customer_name = $7 AND customer_email = $8
         AND customer_phone = $9 AND special_requests = $10 AND total_price = $11`,
        [bookingId, packageName, travelDate, adults, children, hotelType, customerName, customerEmail, customerPhone, specialRequests, totalPrice],
      )
      if (!previous.rows.length) return res.status(409).json({ error: 'This reference is already in use. Return to the journey and start a new request.' })
    }
    res.json({ success: true, bookingId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/bookings/:bookingId/status', requireAdminAuth, async (req, res) => {
  try {
    await ensureBookingsAuditSchema().catch(() => {})
    const { bookingId } = req.params
    const { status, paymentStatus, callStatus, adminNotes, totalPrice } = req.body || {}
    const parsedPrice = totalPrice !== undefined && totalPrice !== null ? Number(totalPrice) : null

    if (
      (status === undefined && paymentStatus === undefined && callStatus === undefined && adminNotes === undefined && parsedPrice === null) ||
      (status !== undefined && !bookingStatuses.has(status)) ||
      (paymentStatus !== undefined && !paymentStatuses.has(paymentStatus)) ||
      (callStatus !== undefined && !callStatuses.has(callStatus)) ||
      (adminNotes !== undefined && (typeof adminNotes !== 'string' || adminNotes.length > 1500)) ||
      (parsedPrice !== null && (!Number.isInteger(parsedPrice) || parsedPrice < 0 || parsedPrice > 2_147_483_647))
    ) {
      return res.status(400).json({ error: 'Choose valid booking status, call status, or quotation details.' })
    }

    const result = await pool.query(
      `UPDATE bookings
       SET status = COALESCE($1, status),
           payment_status = COALESCE($2, payment_status),
           call_status = COALESCE($3, call_status),
           admin_notes = COALESCE($4, admin_notes),
           total_price = COALESCE($5, total_price),
           status_updated_at = NOW()
       WHERE booking_id = $6`,
      [
        status ?? null,
        paymentStatus ?? null,
        callStatus ?? null,
        adminNotes !== undefined ? sanitizeText(adminNotes) : null,
        parsedPrice,
        bookingId,
      ]
    )
    if (!result.rowCount) return res.status(404).json({ error: 'Booking not found.' })
    res.json({ success: true, bookingId, status, paymentStatus, callStatus, adminNotes, totalPrice: parsedPrice })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/bookings/:bookingId', requireAdminAuth, async (req, res) => {
  try {
    const { bookingId } = req.params
    await pool.query('DELETE FROM bookings WHERE booking_id = $1', [bookingId])
    res.json({ success: true, deleted: bookingId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 4. CUSTOM TRIP INQUIRIES (CRM LEADS - RESTRICTED TO ADMIN)
// ========================================================
let inquiryDetailsSchema
const ensureInquiryDetailsSchema = () => {
  inquiryDetailsSchema ??= pool
    .query(`
      ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS travel_details JSONB;
      ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS call_status VARCHAR(60) DEFAULT 'Not Called';
      ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS admin_notes TEXT DEFAULT '';
      ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS quoted_price INTEGER DEFAULT 0;
      ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW();
    `)
    .catch((error) => {
      inquiryDetailsSchema = undefined
      throw error
    })
  return inquiryDetailsSchema
}

app.get('/api/inquiries', requireAdminAuth, async (req, res) => {
  try {
    await ensureInquiryDetailsSchema().catch(() => {})
    const { rows } = await pool.query('SELECT * FROM inquiries ORDER BY created_at DESC')
    const formatted = rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      preferredDestination: r.preferred_destination,
      travelMonth: r.travel_month,
      travelStart: r.travel_details?.travelStart,
      travelEnd: r.travel_details?.travelEnd,
      travelSeason: r.travel_details?.travelSeason,
      sourcePage: r.travel_details?.sourcePage,
      sourceTitle: r.travel_details?.sourceTitle,
      travelersCount: r.travelers_count,
      budgetPerPerson: r.budget_per_person,
      tripType: r.trip_type,
      notes: r.notes,
      status: r.status,
      assignedAgent: r.assigned_agent,
      callStatus: r.call_status || 'Not Called',
      adminNotes: r.admin_notes || '',
      quotedPrice: r.quoted_price ?? 0,
      statusUpdatedAt: r.status_updated_at || r.created_at,
      createdAt: r.created_at,
    }))
    res.json(formatted)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

function isTravelDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = new Date(`${value}T12:00:00Z`)
  return Number.isFinite(time.valueOf()) && time.toISOString().slice(0, 10) === value
}

// Public custom trip inquiry submission with rate-limiting and sanitization
app.post('/api/inquiries', publicSubmissionLimiter, async (req, res) => {
  try {
    const inq = req.body || {}
    const tripType = sanitizeText(inq.tripType) || 'Custom Tour'
    const prefix = tripType === 'Support' ? 'SUP-' : 'INQ-'
    const id = prefix + crypto.randomBytes(8).toString('hex').toUpperCase()
    const fullName = sanitizeText(inq.fullName)
    const email = sanitizeText(inq.email)
    const phone = sanitizeText(inq.phone)
    const preferredDestination = sanitizeText(inq.preferredDestination)
    const travelMonth = sanitizeText(inq.travelMonth)
    const travelersCount = sanitizeText(inq.travelersCount)
    const budgetPerPerson = sanitizeText(inq.budgetPerPerson)
    const notes = sanitizeText(inq.notes)

    if (!fullName || !normalizeBookingPhone(phone)) {
      return res.status(400).json({ error: 'Enter a name and a valid full phone number.' })
    }
    if (fullName.length > 255 || email.length > 255 || phone.length > 60 || preferredDestination.length > 255 ||
        [travelMonth, travelersCount, budgetPerPerson, tripType].some((value) => value.length > 120) || notes.length > 1500) {
      return res.status(400).json({ error: 'Some inquiry details are too long.' })
    }

    const { travelStart, travelEnd } = inq
    if ((travelStart || travelEnd) && (!isTravelDate(travelStart) || !isTravelDate(travelEnd) || travelEnd < travelStart)) {
      return res.status(400).json({ error: 'Choose a valid travel date range.' })
    }
    const details = {
      travelStart: travelStart || undefined,
      travelEnd: travelEnd || undefined,
      travelSeason: sanitizeText(inq.travelSeason).slice(0, 40) || undefined,
      sourcePage: sanitizeText(inq.sourcePage).slice(0, 255) || undefined,
      sourceTitle: sanitizeText(inq.sourceTitle).slice(0, 255) || undefined,
    }
    const values = [id, fullName, email, phone, preferredDestination, travelMonth, travelersCount, budgetPerPerson, tripType, notes, 'New', null]
    if (Object.values(details).some(Boolean)) {
      const save = () => pool.query(
        `INSERT INTO inquiries (id, full_name, email, phone, preferred_destination, travel_month, travelers_count, budget_per_person, trip_type, notes, status, assigned_agent, travel_details)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [...values, JSON.stringify(details)],
      )
      try {
        await save()
      } catch (error) {
        if (error.code !== '42703') throw error
        await ensureInquiryDetailsSchema()
        await save()
      }
    } else await pool.query(
      `INSERT INTO inquiries (id, full_name, email, phone, preferred_destination, travel_month, travelers_count, budget_per_person, trip_type, notes, status, assigned_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      values,
    )
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/inquiries/:id/status', requireAdminAuth, async (req, res) => {
  try {
    await ensureInquiryDetailsSchema().catch(() => {})
    const { id } = req.params
    const { status, assignedAgent, callStatus, adminNotes, quotedPrice } = req.body || {}
    const parsedPrice = quotedPrice !== undefined && quotedPrice !== null ? Number(quotedPrice) : null

    if (
      (status !== undefined && !inquiryStatuses.has(status)) ||
      (assignedAgent != null && (typeof assignedAgent !== 'string' || assignedAgent.length > 120)) ||
      (callStatus !== undefined && !callStatuses.has(callStatus)) ||
      (adminNotes !== undefined && (typeof adminNotes !== 'string' || adminNotes.length > 1500)) ||
      (parsedPrice !== null && (!Number.isInteger(parsedPrice) || parsedPrice < 0 || parsedPrice > 2_147_483_647))
    ) {
      return res.status(400).json({ error: 'Choose a valid inquiry status, call status, or quotation details.' })
    }

    const result = await pool.query(
      `UPDATE inquiries
       SET status = COALESCE($1, status),
           assigned_agent = COALESCE($2, assigned_agent),
           call_status = COALESCE($3, call_status),
           admin_notes = COALESCE($4, admin_notes),
           quoted_price = COALESCE($5, quoted_price),
           status_updated_at = NOW()
       WHERE id = $6`,
      [
        status ?? null,
        assignedAgent ?? null,
        callStatus ?? null,
        adminNotes !== undefined ? sanitizeText(adminNotes) : null,
        parsedPrice,
        id,
      ]
    )
    if (!result.rowCount) return res.status(404).json({ error: 'Inquiry not found.' })
    res.json({ success: true, id, status, assignedAgent, callStatus, adminNotes, quotedPrice: parsedPrice })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/inquiries/:id', requireAdminAuth, async (req, res) => {
  try {
    const { id } = req.params
    await pool.query('DELETE FROM inquiries WHERE id = $1', [id])
    res.json({ success: true, deleted: id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 5. STAYS & RESORTS
// ========================================================
async function fetchPublicStays() {
  const { rows } = await pool.query('SELECT * FROM stays ORDER BY price_num DESC')
  return rows.map((r) => ({
    id: r.id,
    city: r.city,
    state: r.state,
    type: r.type,
    name: r.name,
    price: r.price,
    priceNum: r.price_num,
    rating: Number(r.rating ?? 0),
    image: r.image,
    amenities: typeof r.amenities === 'string' ? JSON.parse(r.amenities) : r.amenities || [],
    isHomeFeatured: r.is_home_featured ?? true,
    homeDisplayOrder: r.home_display_order ?? 0,
    description: r.description,
    googleRating: r.google_rating == null ? undefined : Number(r.google_rating),
    googleReviewsCount: r.google_reviews_count ?? undefined,
    googleMapsUrl: r.google_maps_url ?? undefined,
    contactName: r.contact_name ?? undefined,
    contactPhone: r.contact_phone ?? undefined,
    customizationOptions: normalizeCustomizationOptions(parseJsonField(r.customization_options, [])),
  }))
}

app.get('/api/stays', async (req, res) => {
  try {
    res.json(await fetchPublicStays())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/stays', requireAdminAuth, async (req, res) => {
  try {
    const s = req.body
    const id = s.id || `stay-${Date.now()}`
    const amenities = JSON.stringify(s.amenities || [])
    await pool.query(
      `INSERT INTO stays (
        id, city, state, type, name, price, price_num, rating, image, amenities, description,
        google_rating, google_reviews_count, google_maps_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT (id) DO UPDATE SET
        city = EXCLUDED.city,
        state = EXCLUDED.state,
        type = EXCLUDED.type,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        price_num = EXCLUDED.price_num,
        rating = EXCLUDED.rating,
        image = EXCLUDED.image,
        amenities = EXCLUDED.amenities,
        description = EXCLUDED.description,
        google_rating = EXCLUDED.google_rating,
        google_reviews_count = EXCLUDED.google_reviews_count,
        google_maps_url = EXCLUDED.google_maps_url`,
      [
        id, s.city, s.state, s.type, s.name,
        s.price || `₹${s.priceNum?.toLocaleString('en-IN')}`, s.priceNum,
        s.rating ?? 0, s.image, amenities, s.description || '',
        s.googleRating ?? null, s.googleReviewsCount ?? null, s.googleMapsUrl || null
      ]
    )
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/stays/:id', requireAdminAuth, async (req, res) => {
  try {
    const { id } = req.params
    await pool.query('DELETE FROM stays WHERE id = $1', [id])
    res.json({ success: true, deleted: id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 6. ROAD TRIPS
// ========================================================
async function fetchPublicRoadTrips() {
  const { rows } = await pool.query('SELECT * FROM road_trips ORDER BY days ASC')
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    route: r.route,
    days: r.days,
    distance: r.distance,
    difficulty: r.difficulty,
    image: r.image,
    highlights: typeof r.highlights === 'string' ? JSON.parse(r.highlights) : r.highlights || [],
    description: r.description,
    stops: typeof r.stops === 'string' ? JSON.parse(r.stops) : r.stops || [],
  }))
}

app.get('/api/road-trips', async (req, res) => {
  try {
    res.json(await fetchPublicRoadTrips())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 7. TRAVEL STORIES
// ========================================================
async function fetchPublicStories() {
  const { rows } = await pool.query('SELECT * FROM stories ORDER BY id ASC')
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    author: r.author,
    date: r.date,
    readTime: r.read_time,
    image: r.image,
    snippet: r.snippet,
    content: typeof r.content === 'string' ? JSON.parse(r.content) : r.content || [],
  }))
}

app.get('/api/stories', async (req, res) => {
  try {
    res.json(await fetchPublicStories())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 8. OFFERS & PROMOTIONS
// ========================================================
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function offerExpiry(label) {
  if (isTravelDate(label)) return label
  const legacy = /^(?:valid (?:until|till) )?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\s+(\d{4})$/i.exec(label)
  if (!legacy) return null
  const month = months.indexOf(legacy[2].slice(0, 3).toLowerCase()) + 1
  const date = [legacy[3], String(month).padStart(2, '0'), legacy[1].padStart(2, '0')].join('-')
  return isTravelDate(date) ? date : null
}

let offersDiscountSchema
function ensureOffersDiscountSchema() {
  offersDiscountSchema ??= pool
    .query(`
      ALTER TABLE offers ADD COLUMN IF NOT EXISTS discount_type VARCHAR(30) DEFAULT 'percentage';
      ALTER TABLE offers ADD COLUMN IF NOT EXISTS discount_value INTEGER DEFAULT 0;
    `)
    .catch((error) => {
      offersDiscountSchema = undefined
      throw error
    })
  return offersDiscountSchema
}

async function fetchPublicOffers(includeExpired = false) {
  await ensureOffersDiscountSchema().catch(() => {})
  const { rows } = await pool.query('SELECT * FROM offers ORDER BY id ASC')
  const today = localToday()
  const formatted = rows.map((r) => ({
    id: r.id,
    code: r.code,
    title: r.title,
    discountText: r.discount_text,
    discountType: r.discount_type || undefined,
    discountValue: r.discount_value ?? 0,
    tag: r.tag,
    validTill: r.valid_till,
    expiresOn: offerExpiry(r.valid_till),
    description: r.description,
    minBooking: r.min_booking,
    image: r.image,
  }))
  return includeExpired ? formatted : formatted.filter((offer) => !offer.expiresOn || offer.expiresOn >= today)
}

async function listOffers(req, res) {
  try {
    res.json(await fetchPublicOffers(Boolean(req.adminUser)))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

app.get('/api/offers', listOffers)
app.get('/api/admin/offers', requireAdminAuth, listOffers)

app.post('/api/offers', requireAdminAuth, async (req, res) => {
  try {
    await ensureOffersDiscountSchema().catch(() => {})
    const o = req.body
    const id = o.id || `offer-${Date.now()}`
    const discountType = ['percentage', 'flat', 'free_child'].includes(o.discountType)
      ? o.discountType
      : 'percentage'
    const discountValue = Number.isFinite(Number(o.discountValue)) ? Math.max(0, Math.round(Number(o.discountValue))) : 0
    await pool.query(
      `INSERT INTO offers (id, code, title, discount_text, discount_type, discount_value, tag, valid_till, description, min_booking, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO UPDATE SET
         code = EXCLUDED.code,
         title = EXCLUDED.title,
         discount_text = EXCLUDED.discount_text,
         discount_type = EXCLUDED.discount_type,
         discount_value = EXCLUDED.discount_value,
         tag = EXCLUDED.tag,
         valid_till = EXCLUDED.valid_till,
         description = EXCLUDED.description,
         min_booking = EXCLUDED.min_booking,
         image = EXCLUDED.image`,
      [id, o.code, o.title, o.discountText, discountType, discountValue, o.tag, o.validTill, o.description, o.minBooking, o.image]
    )
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/offers/:id', requireAdminAuth, async (req, res) => {
  try {
    const { id } = req.params
    await pool.query('DELETE FROM offers WHERE id = $1', [id])
    res.json({ success: true, deleted: id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 8.5 INSTAGRAM REELS & CUSTOMER VIDEO REVIEWS
// ========================================================
const ALLOWED_REEL_CATEGORIES = new Set(['Couple', 'Family', 'Bachelors', 'Adventure'])

let reelsSchemaReady
const ensureReelsSchema = () => {
  reelsSchemaReady ??= pool
    .query('ALTER TABLE instagram_reels ADD COLUMN IF NOT EXISTS category VARCHAR(60)')
    .catch((error) => {
      reelsSchemaReady = undefined
      throw error
    })
  return reelsSchemaReady
}

function normalizeReelCategory(value) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed) return null
  return ALLOWED_REEL_CATEGORIES.has(trimmed) ? trimmed : undefined
}

function formatReelRow(r) {
  return {
    id: r.id,
    title: r.title,
    place: r.place,
    customerName: r.customer_name,
    rating: Number(r.rating) || 5.0,
    reviewQuote: r.review_quote,
    videoUrl: r.video_url,
    posterUrl: r.poster_url,
    instagramUrl: r.instagram_url || '',
    duration: r.duration || '0:45',
    displayOrder: Number(r.display_order) || 0,
    category: r.category || undefined,
  }
}

async function fetchPublicReels() {
  await ensureReelsSchema().catch(() => {})
  const { rows } = await pool.query('SELECT * FROM instagram_reels ORDER BY display_order ASC, id ASC')
  return rows.map(formatReelRow)
}

app.get('/api/reels', async (req, res) => {
  try {
    res.json(await fetchPublicReels())
  } catch (err) {
    console.error('Could not load reels:', err.message)
    res.status(503).json({ error: 'Could not load reels.' })
  }
})

async function updateReelHandler(req, res) {
  try {
    await ensureReelsSchema().catch(() => {})
    const id = req.params.id || req.body?.id
    if (!id) {
      return res.status(400).json({ error: 'Reel ID is required.' })
    }
    const {
      instagramUrl,
      reviewQuote,
      customerName,
      rating,
      title,
      place,
      displayOrder,
      videoUrl,
      posterUrl,
      duration,
      category,
    } = req.body || {}

    const normalizedCategory = category !== undefined ? normalizeReelCategory(category) : undefined
    if (category !== undefined && normalizedCategory === undefined) {
      return res.status(400).json({ error: 'Category must be Couple, Family, Bachelors, or Adventure.' })
    }

    const existing = await pool.query('SELECT * FROM instagram_reels WHERE id = $1', [id])
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reel not found' })
    }

    const current = existing.rows[0]
    const runUpdate = () =>
      pool.query(
        `UPDATE instagram_reels
         SET instagram_url = $1,
             review_quote = $2,
             customer_name = $3,
             rating = $4,
             title = $5,
             place = $6,
             display_order = $7,
             video_url = $8,
             poster_url = $9,
             duration = $10,
             category = $11
         WHERE id = $12
         RETURNING *`,
        [
          instagramUrl !== undefined ? instagramUrl : current.instagram_url,
          reviewQuote !== undefined ? reviewQuote : current.review_quote,
          customerName !== undefined ? customerName : current.customer_name,
          rating !== undefined ? rating : current.rating,
          title !== undefined ? title : current.title,
          place !== undefined ? place : current.place,
          displayOrder !== undefined ? displayOrder : current.display_order,
          videoUrl !== undefined ? videoUrl : current.video_url,
          posterUrl !== undefined ? posterUrl : current.poster_url,
          duration !== undefined ? duration : current.duration,
          category !== undefined ? normalizedCategory : current.category,
          id,
        ]
      )

    let updated
    try {
      updated = await runUpdate()
    } catch (error) {
      if (error.code !== '42703') throw error
      reelsSchemaReady = undefined
      await ensureReelsSchema()
      updated = await runUpdate()
    }

    res.json({
      success: true,
      reel: formatReelRow(updated.rows[0]),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

app.patch('/api/reels/:id', requireAdminAuth, updateReelHandler)
app.put('/api/reels/:id', requireAdminAuth, updateReelHandler)

async function upsertReelHandler(req, res) {
  try {
    const r = req.body ?? {}
    const id = r.id || `reel-${Date.now()}`
    const rating = Number(r.rating)
    const displayOrder = r.displayOrder === undefined ? 0 : Number(r.displayOrder)
    const duration = r.duration || '0:45'
    const normalizedCategory = normalizeReelCategory(r.category)
    if (r.category !== undefined && normalizedCategory === undefined) {
      return res.status(400).json({ error: 'Category must be Couple, Family, Bachelors, or Adventure.' })
    }
    const isMediaUrl = (value) => typeof value === 'string' && /^(?:https?:\/\/|\/(?!\/))\S+$/i.test(value)
    if (!sanitizeText(r.title) || !sanitizeText(r.place) || !sanitizeText(r.customerName) || !sanitizeText(r.reviewQuote) ||
      !Number.isFinite(rating) || rating < 1 || rating > 5 || !isMediaUrl(r.videoUrl) || !isMediaUrl(r.posterUrl) ||
      !/^\d{1,3}:[0-5]\d$/.test(duration) || !Number.isSafeInteger(displayOrder) || displayOrder < 0 || displayOrder > 2147483647) {
      return res.status(400).json({ error: 'Provide the reel details, video, cover, duration, and display order.' })
    }
    if (r.videoUrl.startsWith('/api/reel-videos/')) {
      const videoId = /^\/api\/reel-videos\/([a-f0-9-]{36})$/i.exec(r.videoUrl)?.[1]
      if (!videoId || !(await pool.query('SELECT 1 FROM reel_videos WHERE id::text = $1 AND complete', [videoId])).rows.length) {
        return res.status(400).json({ error: 'Finish uploading the reel video before saving.' })
      }
    }

    const save = () =>
      pool.query(
        `INSERT INTO instagram_reels (id, title, place, customer_name, rating, review_quote, video_url, poster_url, instagram_url, duration, display_order, category)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           place = EXCLUDED.place,
           customer_name = EXCLUDED.customer_name,
           rating = EXCLUDED.rating,
           review_quote = EXCLUDED.review_quote,
           video_url = EXCLUDED.video_url,
           poster_url = EXCLUDED.poster_url,
           instagram_url = EXCLUDED.instagram_url,
           duration = EXCLUDED.duration,
           display_order = EXCLUDED.display_order,
           category = EXCLUDED.category`,
        [
          id,
          r.title,
          r.place,
          r.customerName,
          rating,
          r.reviewQuote,
          r.videoUrl,
          r.posterUrl,
          r.instagramUrl || '',
          duration,
          displayOrder,
          normalizedCategory ?? null,
        ]
      )

    try {
      await save()
    } catch (error) {
      if (error.code !== '42703') throw error
      reelsSchemaReady = undefined
      await ensureReelsSchema()
      await save()
    }
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

app.post('/api/reels', requireAdminAuth, upsertReelHandler)
app.put('/api/reels', requireAdminAuth, upsertReelHandler)

app.delete('/api/reels/:id', requireAdminAuth, async (req, res) => {
  await pool.query('DELETE FROM instagram_reels WHERE id = $1', [req.params.id])
  res.sendStatus(204)
})

// ========================================================
// 9. HERO SLIDES
// ========================================================
async function fetchPublicHeroSlides() {
  const { rows } = await pool.query('SELECT * FROM hero_slides ORDER BY display_order ASC')
  return rows.map((r) => ({
    image: r.image,
    eyebrow: r.eyebrow,
    title: r.title,
    copy: r.copy,
    location: r.location,
    actionRoute: r.action_route,
  }))
}

app.get('/api/hero-slides', async (req, res) => {
  try {
    res.json(await fetchPublicHeroSlides())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 10. REVIEWS & FAQS
// ========================================================
async function fetchPublicReviews() {
  const { rows } = await pool.query('SELECT * FROM reviews ORDER BY id ASC')
  return rows
}

app.get('/api/reviews', async (req, res) => {
  try {
    res.json(await fetchPublicReviews())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/faqs', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM faqs ORDER BY id ASC')
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// 11. DASHBOARD STATISTICS (LIVE AGGREGATIONS FROM DB)
// ========================================================
app.get('/api/stats', requireAdminAuth, async (req, res) => {
  try {
    const revenueRes = await pool.query("SELECT COALESCE(SUM(total_price), 0) as total FROM bookings WHERE status IN ('Confirmed', 'Voucher Issued', 'Completed')")
    const bookingsCountRes = await pool.query('SELECT COUNT(*) as count FROM bookings')
    const confirmedCountRes = await pool.query(
      "SELECT COUNT(*) as count FROM bookings WHERE status IN ('Confirmed', 'Voucher Issued')"
    )
    const inquiriesCountRes = await pool.query('SELECT COUNT(*) as count FROM inquiries')
    const newInquiriesRes = await pool.query("SELECT COUNT(*) as count FROM inquiries WHERE status = 'New'")
    const destinationsCountRes = await pool.query('SELECT COUNT(*) as count FROM destinations')

    res.json({
      totalRevenueINR: parseInt(revenueRes.rows[0].total) || 0,
      totalBookings: parseInt(bookingsCountRes.rows[0].count) || 0,
      confirmedBookings: parseInt(confirmedCountRes.rows[0].count) || 0,
      totalInquiries: parseInt(inquiriesCountRes.rows[0].count) || 0,
      newInquiries: parseInt(newInquiriesRes.rows[0].count) || 0,
      activeDestinations: parseInt(destinationsCountRes.rows[0].count) || 0,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ========================================================
// ADD-ON LOCATIONS LIBRARY (Reusable across Destinations & Packages)
// ========================================================
let addonsSchemaReady
async function ensureAddonsSchema() {
  addonsSchemaReady ??= pool
    .query(`
      CREATE TABLE IF NOT EXISTS addon_locations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        subtitle TEXT,
        extra_days INTEGER NOT NULL DEFAULT 1,
        extra_nights INTEGER NOT NULL DEFAULT 1,
        price_delta INTEGER NOT NULL DEFAULT 0,
        highlights JSONB DEFAULT '[]'::jsonb,
        allowed_durations JSONB DEFAULT '[]'::jsonb,
        destination_slug TEXT,
        google_maps_url TEXT,
        image TEXT,
        gallery JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE addon_locations
        ADD COLUMN IF NOT EXISTS destination_slug TEXT,
        ADD COLUMN IF NOT EXISTS google_maps_url TEXT,
        ADD COLUMN IF NOT EXISTS image TEXT,
        ADD COLUMN IF NOT EXISTS gallery JSONB DEFAULT '[]'::jsonb;
    `)
    .then(async () => {
      const destRows = await pool.query('SELECT slug, customization_options FROM destinations').catch(() => ({ rows: [] }))
      const pkgRows = await pool.query('SELECT destination_slug, customization_options FROM packages').catch(() => ({ rows: [] }))
      for (const row of [...destRows.rows, ...pkgRows.rows]) {
        const destSlug = row.slug || row.destination_slug || null
        const list = normalizeCustomizationOptions(parseJsonField(row.customization_options, []))
        await syncAddonsFromStops(list, destSlug)
      }
    })
    .catch((error) => {
      addonsSchemaReady = undefined
      throw error
    })
  return addonsSchemaReady
}

async function syncAddonsFromStops(stops, fallbackDestinationSlug = null) {
  if (!Array.isArray(stops) || stops.length === 0) return
  for (const stop of stops) {
    if (!stop?.id || !stop?.name) continue
    await pool.query(
      `INSERT INTO addon_locations (id, name, subtitle, extra_days, extra_nights, price_delta, highlights, allowed_durations, destination_slug, google_maps_url, image, gallery)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         destination_slug = COALESCE(addon_locations.destination_slug, EXCLUDED.destination_slug),
         image = COALESCE(EXCLUDED.image, addon_locations.image),
         google_maps_url = COALESCE(EXCLUDED.google_maps_url, addon_locations.google_maps_url),
         gallery = CASE WHEN jsonb_array_length(EXCLUDED.gallery) > 0 THEN EXCLUDED.gallery ELSE addon_locations.gallery END`,
      [
        stop.id,
        stop.name,
        stop.subtitle || null,
        stop.extraDays ?? 1,
        stop.extraNights ?? 1,
        stop.priceDelta ?? 0,
        JSON.stringify(stop.highlights ?? []),
        JSON.stringify(stop.allowedDurations ?? []),
        stop.destinationSlug || fallbackDestinationSlug || null,
        stop.googleMapsUrl || null,
        stop.image || null,
        JSON.stringify(stop.gallery ?? []),
      ]
    )
  }
}

async function fetchPublicAddons() {
  await ensureAddonsSchema().catch(() => {})
  const { rows } = await pool.query('SELECT * FROM addon_locations ORDER BY name ASC')
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    subtitle: r.subtitle ?? undefined,
    extraDays: r.extra_days ?? 1,
    extraNights: r.extra_nights ?? 1,
    priceDelta: r.price_delta ?? 0,
    highlights: parseJsonField(r.highlights, []),
    allowedDurations: parseJsonField(r.allowed_durations, []),
    destinationSlug: r.destination_slug ?? undefined,
    googleMapsUrl: r.google_maps_url ?? undefined,
    image: r.image ?? undefined,
    gallery: parseJsonField(r.gallery, []),
  }))
}

app.get('/api/addons', async (req, res) => {
  try {
    res.json(await fetchPublicAddons())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/addons', requireAdminAuth, async (req, res) => {
  try {
    await ensureAddonsSchema()
    const body = req.body || {}
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    if (!name) return res.status(400).json({ error: 'Add-on location name is required.' })
    const rawId = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const id = rawId || `addon-${Date.now()}`
    const subtitle = typeof body.subtitle === 'string' && body.subtitle.trim() ? body.subtitle.trim().slice(0, 200) : null
    const extraDays = Math.max(0, Number.parseInt(body.extraDays ?? 1, 10) || 0)
    const extraNights = Math.max(0, Number.parseInt(body.extraNights ?? 1, 10) || 0)
    const priceDelta = Math.max(0, Math.round(Number(body.priceDelta ?? 0) || 0))
    const highlights = JSON.stringify(Array.isArray(body.highlights) ? body.highlights.map((h) => String(h).trim()).filter(Boolean) : [])
    const allowedDurations = JSON.stringify(Array.isArray(body.allowedDurations) ? body.allowedDurations.map((d) => String(d).trim()).filter(Boolean) : [])
    const destinationSlug = typeof body.destinationSlug === 'string' && body.destinationSlug.trim() ? body.destinationSlug.trim() : null
    const googleMapsUrl = typeof body.googleMapsUrl === 'string' && body.googleMapsUrl.trim() ? body.googleMapsUrl.trim() : null
    const image = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : null
    const gallery = JSON.stringify(Array.isArray(body.gallery) ? body.gallery.map((g) => String(g).trim()).filter(Boolean) : [])

    await pool.query(
      `INSERT INTO addon_locations (id, name, subtitle, extra_days, extra_nights, price_delta, highlights, allowed_durations, destination_slug, google_maps_url, image, gallery)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         subtitle = EXCLUDED.subtitle,
         extra_days = EXCLUDED.extra_days,
         extra_nights = EXCLUDED.extra_nights,
         price_delta = EXCLUDED.price_delta,
         highlights = EXCLUDED.highlights,
         allowed_durations = EXCLUDED.allowed_durations,
         destination_slug = EXCLUDED.destination_slug,
         google_maps_url = EXCLUDED.google_maps_url,
         image = EXCLUDED.image,
         gallery = EXCLUDED.gallery`,
      [id, name, subtitle, extraDays, extraNights, priceDelta, highlights, allowedDurations, destinationSlug, googleMapsUrl, image, gallery]
    )
    res.json({ success: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/addons/:id', requireAdminAuth, async (req, res) => {
  try {
    await ensureAddonsSchema()
    await pool.query('DELETE FROM addon_locations WHERE id = $1', [req.params.id])
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Consolidated public catalog bootstrap (reduces initial client waterfall to 1 request; strictly zero PII)
app.get('/api/bootstrap', async (req, res) => {
  try {
    const [
      destinations,
      packages,
      stays,
      roadTrips,
      stories,
      offers,
      heroSlides,
      reels,
      reviews,
      storefront,
      addons,
    ] = await Promise.all([
      fetchPublicDestinations(),
      fetchPublicPackages(),
      fetchPublicStays(),
      fetchPublicRoadTrips(),
      fetchPublicStories(),
      fetchPublicOffers(false),
      fetchPublicHeroSlides(),
      fetchPublicReels(),
      fetchPublicReviews(),
      fetchStorefrontConfig(pool),
      fetchPublicAddons(),
    ])

    res.json({
      destinations,
      packages,
      stays,
      roadTrips,
      stories,
      offers,
      heroSlides,
      reels,
      reviews,
      storefront,
      addons,
      healthy: true,
    })
  } catch (err) {
    console.error('Bootstrap catalog fetch failed:', err.message)
    res.status(503).json({ error: 'Catalog bootstrap unavailable.' })
  }
})

export { app }
export default app
