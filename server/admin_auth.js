import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'
import { promisify } from 'node:util'
import { pool } from './db.js'
import { sendAdminPasswordReset, smtpConfigured } from './admin_mail.js'

const deriveKey = promisify(scrypt)
const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const bootstrapHash = process.env.ADMIN_PASSWORD_HASH || ''
const legacyPassword = process.env.ADMIN_PASSWORD || ''
const jwtSecret = process.env.JWT_SECRET || ''
const emailConfigured = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) &&
  /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(bootstrapHash) && jwtSecret.length >= 32
const localLegacy = !adminEmail && !process.env.DATABASE_URL && process.env.VERCEL !== '1' &&
  process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(process.env.PGHOST || 'localhost') &&
  legacyPassword.length >= 16 && jwtSecret.length >= 32
const sessionSeconds = 12 * 3600
const resetNotice = 'If that address is configured for admin access, a reset link will be sent.'
let schemaReady
let nextCleanupAt = 0

async function prepareSchema() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT pg_advisory_xact_lock(hashtext('crazy_travels_admin_auth'))")
    await client.query(`
      CREATE TABLE IF NOT EXISTS crazy_admin_accounts (
        email text PRIMARY KEY,
        password_hash text NOT NULL,
        session_version integer NOT NULL DEFAULT 1,
        reset_hash text,
        reset_expires_at timestamptz,
        reset_requested_at timestamptz
      );
      CREATE TABLE IF NOT EXISTS crazy_admin_rate_limits (
        rate_key text PRIMARY KEY,
        attempts integer NOT NULL,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX IF NOT EXISTS crazy_admin_rate_expiry ON crazy_admin_rate_limits(expires_at);
      ALTER TABLE crazy_admin_accounts ENABLE ROW LEVEL SECURITY;
      ALTER TABLE crazy_admin_rate_limits ENABLE ROW LEVEL SECURITY;
    `)
    await client.query(
      'INSERT INTO crazy_admin_accounts (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING',
      [adminEmail, bootstrapHash],
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

function ensureAdminSchema() {
  schemaReady ??= prepareSchema().catch((error) => {
    schemaReady = undefined
    throw error
  })
  return schemaReady
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(password, salt, 64)
  return salt + ':' + key.toString('hex')
}

function safeEqual(left, right) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function passwordMatches(password, hash) {
  const [salt, expected] = hash.split(':')
  if (!salt || !expected) return false
  const key = await deriveKey(password, salt, 64)
  return safeEqual(key.toString('hex'), expected)
}

function digestToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

async function adminRateLimit(req, action, maximum) {
  const forwarded = process.env.VERCEL === '1'
    ? req.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : undefined
  const ip = forwarded && isIP(forwarded) ? forwarded : req.ip || req.socket.remoteAddress || 'unknown'
  const key = createHmac('sha256', jwtSecret).update(action + ':' + ip).digest('hex')
  // Expired keys are removed by a periodically executed, indexed cleanup.
  if (Date.now() >= nextCleanupAt) {
    nextCleanupAt = Date.now() + 60_000
    await pool.query('DELETE FROM crazy_admin_rate_limits WHERE expires_at <= NOW()')
  }
  const { rowCount } = await pool.query(`
    INSERT INTO crazy_admin_rate_limits (rate_key, attempts, expires_at)
    VALUES ($1, 1, NOW() + INTERVAL '15 minutes')
    ON CONFLICT (rate_key) DO UPDATE SET
      attempts = CASE WHEN crazy_admin_rate_limits.expires_at <= NOW() THEN 1 ELSE crazy_admin_rate_limits.attempts + 1 END,
      expires_at = CASE WHEN crazy_admin_rate_limits.expires_at <= NOW()
        THEN EXCLUDED.expires_at ELSE crazy_admin_rate_limits.expires_at END
    WHERE crazy_admin_rate_limits.expires_at <= NOW() OR crazy_admin_rate_limits.attempts < $2
    RETURNING rate_key
  `, [key, maximum])
  return rowCount ? key : null
}

function sendLimited(res) {
  return res.set('Retry-After', '900').status(429).json({ error: 'Too many attempts. Try again in a few minutes.' })
}

function tokenSignature(header, payload) {
  return createHmac('sha256', jwtSecret).update(header + '.' + payload).digest('base64url')
}

function generateAdminToken(account) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const issuedAt = Math.floor(Date.now() / 1000)
  const payload = Buffer.from(JSON.stringify({
    role: 'admin',
    ...(account ? { email: account.email, version: account.session_version } : { local: true }),
    iat: issuedAt,
    exp: issuedAt + sessionSeconds,
  })).toString('base64url')
  return header + '.' + payload + '.' + tokenSignature(header, payload)
}

function verifyAdminToken(token) {
  if (!(emailConfigured || localLegacy) || typeof token !== 'string' || token.length > 1024) return null
  const [header, payload, signature, extra] = token.split('.')
  if (extra !== undefined || !header || !payload || !signature || !safeEqual(signature, tokenSignature(header, payload))) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return data?.role === 'admin' && Number.isInteger(data.exp) && data.exp > Math.floor(Date.now() / 1000)
      ? data
      : null
  } catch {
    return null
  }
}

export async function requireAdminAuth(req, res, next) {
  res.set('Cache-Control', 'no-store')
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
  const session = verifyAdminToken(token)
  if (session && (emailConfigured ? session.email === adminEmail && Number.isInteger(session.version) : localLegacy && session.local)) {
    try {
      if (emailConfigured) {
        await ensureAdminSchema()
        const { rowCount } = await pool.query(
          'SELECT 1 FROM crazy_admin_accounts WHERE email = $1 AND session_version = $2',
          [adminEmail, session.version],
        )
        if (!rowCount) return res.status(401).json({ error: 'Admin session expired. Sign in again.' })
      }
      req.adminUser = session
      return next()
    } catch (error) {
      console.error('Admin session verification unavailable:', error.code || error.name)
      return res.status(503).json({ error: 'Admin sign-in is temporarily unavailable.' })
    }
  }
  return res.status(401).json({ error: 'Admin authorization required.' })
}

function resetUrl(token) {
  const origin = new URL(process.env.APP_URL || 'https://crazy-travels-rho.vercel.app')
  if (origin.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(origin.hostname)) {
    throw new Error('APP_URL must use HTTPS.')
  }
  return new URL('/#/admin/reset-password?token=' + encodeURIComponent(token), origin).href
}

export function registerAdminAuth(app, deliverReset = sendAdminPasswordReset) {
  app.use('/api/admin', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  app.post('/api/admin/login', async (req, res) => {
    if (!emailConfigured && !localLegacy) return res.status(503).json({ error: 'Admin sign-in is unavailable.' })
    const { email, password } = req.body || {}
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 128) {
      return res.status(400).json({ error: 'Enter your admin email and password.' })
    }
    if (localLegacy && !safeEqual(password, legacyPassword)) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }

    try {
      let account
      if (emailConfigured) {
        await ensureAdminSchema()
        const key = await adminRateLimit(req, 'login', 8)
        if (!key) return sendLimited(res)
        const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
        if (inputEmail === adminEmail) {
          const result = await pool.query(
            'SELECT email, password_hash, session_version FROM crazy_admin_accounts WHERE email = $1', [adminEmail],
          )
          account = result.rows[0]
        }
        const matches = await passwordMatches(password, account?.password_hash || bootstrapHash)
        if (!account || !matches) return res.status(401).json({ error: 'Incorrect email or password.' })
        await pool.query('DELETE FROM crazy_admin_rate_limits WHERE rate_key = $1', [key])
      }
      return res.json({
        success: true,
        token: generateAdminToken(account),
        expiresAt: Date.now() + sessionSeconds * 1000,
      })
    } catch (error) {
      console.error('Admin login unavailable:', error.code || error.name)
      return res.status(503).json({ error: 'Admin sign-in is temporarily unavailable.' })
    }
  })

  app.post('/api/admin/forgot-password', async (req, res) => {
    if (!emailConfigured || (deliverReset === sendAdminPasswordReset && !smtpConfigured())) {
      return res.status(503).json({ error: 'Password reset is temporarily unavailable.' })
    }
    try {
      await ensureAdminSchema()
      if (!await adminRateLimit(req, 'forgot-password', 5)) return sendLimited(res)
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
      if (email === adminEmail) {
        const token = randomBytes(32).toString('base64url')
        const hash = digestToken(token)
        const { rowCount } = await pool.query(`
          UPDATE crazy_admin_accounts SET
            reset_hash = $2, reset_expires_at = NOW() + INTERVAL '20 minutes', reset_requested_at = NOW()
          WHERE email = $1 AND (reset_requested_at IS NULL OR reset_requested_at <= NOW() - INTERVAL '90 seconds')
          RETURNING email
        `, [adminEmail, hash])
        if (rowCount) {
          try {
            await deliverReset(adminEmail, resetUrl(token))
          } catch (error) {
            await pool.query(`
              UPDATE crazy_admin_accounts SET reset_hash = NULL, reset_expires_at = NULL, reset_requested_at = NULL
              WHERE email = $1 AND reset_hash = $2
            `, [adminEmail, hash])
            throw error
          }
        }
      }
      return res.json({ success: true, message: resetNotice })
    } catch (error) {
      console.error('Admin password reset email unavailable:', error.code || error.name)
      return res.status(503).json({ error: 'Password reset is temporarily unavailable. Please try again.' })
    }
  })

  app.post('/api/admin/reset-password', async (req, res) => {
    if (!emailConfigured) return res.status(503).json({ error: 'Password reset is temporarily unavailable.' })
    const { token, password } = req.body || {}
    if (typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password) > 128) {
      return res.status(400).json({ error: 'Choose a new password of at least 12 characters and at most 128 bytes.' })
    }
    const invalidToken = () => res.status(400).json({ error: 'This reset link is invalid or expired. Request a new one.' })
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return invalidToken()
    try {
      await ensureAdminSchema()
      if (!await adminRateLimit(req, 'reset-password', 8)) return sendLimited(res)
      const hash = digestToken(token)
      const { rowCount } = await pool.query(`
        UPDATE crazy_admin_accounts SET
          password_hash = $3, session_version = session_version + 1,
          reset_hash = NULL, reset_expires_at = NULL, reset_requested_at = NULL
        WHERE email = $1 AND reset_hash = $2 AND reset_expires_at > NOW()
        RETURNING email
      `, [adminEmail, hash, await hashPassword(password)])
      if (!rowCount) return invalidToken()
      return res.json({ success: true, message: 'Password changed. Sign in with your new password.' })
    } catch (error) {
      console.error('Admin password reset unavailable:', error.code || error.name)
      return res.status(503).json({ error: 'Password reset is temporarily unavailable. Please try again.' })
    }
  })
}
