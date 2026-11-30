import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { createServer } from 'vite'

if (process.env.DATABASE_URL || !['127.0.0.1', 'localhost'].includes(process.env.PGHOST) ||
    process.env.PGDATABASE !== 'crazy_tours_db') {
  throw new Error('Set PGHOST to loopback and PGDATABASE to crazy_tours_db in .env.development.local. Leave DATABASE_URL unset.')
}
if ((process.env.ADMIN_PASSWORD?.length ?? 0) < 16 || (process.env.JWT_SECRET?.length ?? 0) < 32) {
  throw new Error('Set unique ADMIN_PASSWORD and JWT_SECRET values in .env.development.local first.')
}

const { pool } = await import('./db.js')
const { migrateStorefront } = await import('./migrate_storefront.js')
const { default: app } = await import('./app.js')
let vite
let server
try {
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
  await pool.query('CREATE TABLE IF NOT EXISTS local_catalog_setup (section text PRIMARY KEY)')
  const { rows: [storefront] } = await pool.query("SELECT to_regclass('public.homepage_specials') AS table_name")
  if (!storefront.table_name) await migrateStorefront()

  vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null }, appType: 'custom' })
  const catalog = await vite.ssrLoadModule('/src/data/travelData.ts')
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const send = async (route, body, token) => {
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = 'Bearer ' + token
    const response = await fetch(url + '/api/' + route, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!response.ok) throw new Error('Could not seed ' + route + ': ' + (body.id ?? body.slug ?? response.status))
    return response.json()
  }
  const { token } = await send('admin/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
  const sections = [
    ['destinations', 'destinations', 'slug', catalog.nationalDestinations],
    ['packages', 'packages', 'id', catalog.allPackages],
    ['stays', 'stays', 'id', catalog.hotelStays],
    ['offers', 'offers', 'id', catalog.offers],
    ['instagram_reels', 'reels', 'id', catalog.instagramReels],
  ]
  for (const [table, route, key, entries] of sections) {
    const completed = await pool.query('SELECT 1 FROM local_catalog_setup WHERE section = $1', [table])
    if (completed.rowCount) continue
    const { rows } = await pool.query('SELECT ' + key + ' FROM ' + table)
    const existing = new Set(rows.map((row) => row[key]))
    for (const entry of entries) {
      if (existing.has(entry[key])) continue
      try {
        await send(route, entry, token)
      } catch (error) {
        console.error('Initial import stopped at ' + route + ' / ' + entry[key])
        throw error
      }
    }
    await pool.query('INSERT INTO local_catalog_setup (section) VALUES ($1) ON CONFLICT DO NOTHING', [table])
  }

  const { defaultStorefrontConfig } = await vite.ssrLoadModule('/src/services/dataStore.ts')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const previousCover = '/src/assets/wayfare-social-himachal.webp'
    const publicCover = '/catalog-photos/wayfare-social-himachal.webp'
    await client.query('UPDATE destinations SET image = $1 WHERE image = $2', [publicCover, previousCover])
    await client.query('UPDATE destinations SET gallery = replace(gallery::text, $2, $1)::jsonb WHERE gallery ? $2', [publicCover, previousCover])
    await client.query('UPDATE stories SET image = $1 WHERE image = $2', [publicCover, previousCover])
    const storefrontSetup = await client.query("INSERT INTO local_catalog_setup (section) VALUES ('storefront') ON CONFLICT DO NOTHING RETURNING section")
    if (storefrontSetup.rowCount) {
      const board = defaultStorefrontConfig.boardFeature
      await client.query(
        'UPDATE homepage_board_feature SET partner_badge=$1, headline=$2, description=$3, image=$4, action_route=$5, action_label=$6 WHERE headline=$7 AND action_route=$8',
        [board.partnerBadge, board.headline, board.description, board.image, board.actionRoute, board.actionLabel, 'Hampi, beyond the monuments', 'destination/hampi'],
      )
      for (const special of defaultStorefrontConfig.specials) {
        await client.query(
          'UPDATE homepage_specials SET badge=$1, title=$2, description=$3, price_num=$4, image=$5, action_route=$6, action_label=$7 WHERE slot_index=$8 AND action_route IN ($9, $10, $11)',
          [special.badge, special.title, special.description, special.priceNum, special.image, special.actionRoute, special.actionLabel, special.slotIndex, 'destination/srinagar', 'destination/munnar', 'road-trips'],
        )
      }
      for (const key of ['hero', 'hero_video']) {
        const header = defaultStorefrontConfig.sectionHeaders[key]
        await client.query(
          'INSERT INTO homepage_section_headers (section_key,kicker,title,subtitle) VALUES ($1,$2,$3,$4) ON CONFLICT (section_key) DO NOTHING',
          [key, header.kicker, header.title, header.subtitle],
        )
      }
    }
    for (const trip of catalog.roadTrips) {
      await client.query(
        'INSERT INTO road_trips (id,name,route,days,distance,difficulty,image,highlights,description,stops) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING',
        [trip.id, trip.name, trip.route, trip.days, trip.distance, trip.difficulty, trip.image,
          JSON.stringify(trip.highlights), trip.description, JSON.stringify(trip.stops)],
      )
    }
    for (const story of catalog.stories) {
      await client.query(
        'INSERT INTO stories (id,title,category,author,date,read_time,image,snippet,content) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING',
        [story.id, story.title, story.category, story.author, story.date, story.readTime, story.image, story.snippet, JSON.stringify(story.content)],
      )
    }
    for (const faq of catalog.faqs) {
      await client.query(
        'INSERT INTO faqs (question,answer,category) SELECT $1,$2,$3 WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = $1)',
        [faq.question, faq.answer, faq.category],
      )
    }
    for (const review of catalog.reviews) {
      await client.query(
        'INSERT INTO reviews (id,quote,name,trip,rating,avatar) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING',
        [review.id, review.quote, review.name, review.trip, review.rating, review.avatar],
      )
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
  console.log('Local PostgreSQL schema and storefront catalog are ready.')
} finally {
  if (server) await new Promise((resolve) => server.close(resolve))
  await vite?.close()
  await pool.end()
}
