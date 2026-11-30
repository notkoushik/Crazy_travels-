import assert from 'node:assert/strict'
import { randomUUID, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import express from 'express'

test('email sign-in and password reset revoke prior sessions and consume a link once', async () => {
  assert.ok(['localhost', '127.0.0.1'].includes(process.env.PGHOST))
  assert.match(process.env.PGDATABASE || '', /^crazy_admin_test\w*$/)
  assert.ok(!process.env.DATABASE_URL, 'Use an isolated local PostgreSQL database.')

  const testEmail = randomUUID() + '@example.org'
  const oldPassword = 'temporary-qa-admin-password'
  const newPassword = 'replacement-qa-password'
  const salt = 'b13a31c055868f355fff122a95988d11'
  Object.assign(process.env, {
    ADMIN_EMAIL: testEmail,
    ADMIN_PASSWORD_HASH: salt + ':' + scryptSync(oldPassword, salt, 64).toString('hex'),
    JWT_SECRET: 'isolated-crazy-travel-admin-test-secret',
    APP_URL: 'http://127.0.0.1:8443',
    SMTP_USER: '',
    SMTP_PASS: '',
  })
  const { registerAdminAuth, requireAdminAuth } = await import('../server/admin_auth.js')
  const { pool } = await import('../server/db.js')
  const deliveries = []
  const app = express()
  app.use(express.json())
  registerAdminAuth(app, async (address, url) => { deliveries.push({ address, url }) })
  app.get('/api/admin/verify', requireAdminAuth, (req, res) => res.json({ email: req.adminUser.email }))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const post = (path, body) => fetch(origin + '/api/admin/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const verify = (token) => fetch(origin + '/api/admin/verify', { headers: { Authorization: 'Bearer ' + token } })

  try {
    assert.equal((await post('login', { email: 'other@example.org', password: oldPassword })).status, 401)
    const original = await post('login', { email: testEmail.toUpperCase(), password: oldPassword })
    assert.equal(original.status, 200)
    const { token: originalToken } = await original.json()
    assert.equal((await (await verify(originalToken)).json()).email, testEmail)

    await post('forgot-password', { email: 'other@example.org' })
    assert.equal(deliveries.length, 0)
    assert.equal((await post('forgot-password', { email: testEmail })).status, 200)
    assert.equal((await post('forgot-password', { email: testEmail })).status, 200)
    assert.equal(deliveries.length, 1)
    assert.equal(deliveries[0].address, testEmail)
    const resetLink = new URL(deliveries[0].url)
    assert.match(resetLink.hash, /^#\/admin\/reset-password\?token=/)
    const token = new URLSearchParams(resetLink.hash.split('?')[1]).get('token')
    const stored = await pool.query('SELECT reset_hash FROM crazy_admin_accounts WHERE email = $1', [testEmail])
    assert.match(stored.rows[0].reset_hash, /^[0-9a-f]{64}$/)
    assert.notEqual(stored.rows[0].reset_hash, token)

    const resets = await Promise.all([1, 2].map(() => post('reset-password', { token, password: newPassword })))
    assert.deepEqual(resets.map((response) => response.status).sort(), [200, 400])
    assert.equal((await verify(originalToken)).status, 401)
    assert.equal((await post('login', { email: testEmail, password: oldPassword })).status, 401)
    assert.equal((await post('login', { email: testEmail, password: newPassword })).status, 200)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    await pool.end()
  }
})
