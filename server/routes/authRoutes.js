import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { Buffer } from 'node:buffer'
import { z } from 'zod'

const derive = promisify(scrypt)
const passwordHash = (password, salt) => derive(password, salt, 64, {
  N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024,
})
const digest = token => createHash('sha256').update(token).digest('hex')
const ttl = 7 * 24 * 60 * 60 * 1000
const cookie = 'rohaa_session'
const cookiePath = '/api/auth'
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{3,32}$/)
const password = z.string().min(8).max(256).refine(value => !!value.trim())
const profile = z.object({
  fullName: z.string().trim().min(1).max(100),
  role: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(100)).max(60).optional(),
  experience: z.string().trim().max(100).optional(),
  preference: z.string().trim().max(100).optional(),
})
const registration = profile.extend({
  username, password,
  email: z.string().trim().toLowerCase().max(254).email(),
  avatarUrl: z.string().max(1400000).regex(/^(?:data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*)?$/).optional(),
})
const project = z.object({
  id: z.string().min(1), title: z.string().trim().min(1).max(100),
  requestText: z.string().min(1).max(10000), status: z.enum(['Active','Closed']),
  createdAt: z.string(), updatedAt: z.string(),
  analysisState: z.enum(['Ready','Analysing','Failed']),
}).passthrough()

function sqliteStore(filename) {
  const db = new DatabaseSync(filename)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
  db.exec([
    'CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL,',
    "email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, profile TEXT NOT NULL,",
    "projects TEXT NOT NULL DEFAULT '[]', revision INTEGER NOT NULL DEFAULT 0);",
    'CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, account TEXT NOT NULL',
    'REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);',
    'CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);',
  ].join(' '))
  return db
}

export function createAuthRouter(storage, secure = false) {
  const db = typeof storage === 'string' ? sqliteStore(storage) : storage
  const router = express.Router()
  const options = { path: cookiePath, httpOnly: true, sameSite: 'strict', secure }
  const publicProfile = row => ({
    ...JSON.parse(row.profile), username: row.username, email: row.email, id: row.id, isGuest: false,
  })
  const workspace = row => ({ user: publicProfile(row), projects: JSON.parse(row.projects), revision: row.revision })
  const error = (res, status, message) => res.status(status).json({ error: message })
  const attempts = new Map()
  function limit(req, res, next) {
    const now = Date.now()
    for (const [ip, entry] of attempts) if (entry.until <= now) attempts.delete(ip)
    const bucket = attempts.get(req.ip) || { until: now + 60000, count: 0 }
    attempts.set(req.ip, bucket)
    if (++bucket.count > 20) return error(res, 429, 'Too many attempts. Try again in a minute.')
    next()
  }

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'GET' && (!req.is('application/json') || req.get('X-Rohaa') !== '1' ||
      ['cross-site','same-site'].includes(req.get('Sec-Fetch-Site')))) {
      return error(res, 403, 'Use the Rohaa app to make this change.')
    }
    const token = (req.headers.cookie || '').match(/(?:^|;\s*)rohaa_session=([a-f0-9]{64})(?:;|$)/)?.[1]
    req.sessionDigest = token ? digest(token) : null
    next()
  })
  router.use(express.json({ limit:'4mb' }))

  async function current(req) {
    if (!req.sessionDigest) return null
    return await db.prepare('SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account WHERE s.digest=? AND s.expires>?')
      .get(req.sessionDigest, Date.now())
  }

  async function revoke(req) {
    await db.prepare('DELETE FROM sessions WHERE digest=? OR expires<=?').run(req.sessionDigest, Date.now())
  }

  async function issue(req, res, account) {
    await revoke(req)
    const token = randomBytes(32).toString('hex')
    await db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token), account.id, Date.now() + ttl)
    res.cookie(cookie, token, { ...options, maxAge: ttl })
    return res.json(workspace(account))
  }

  router.get('/username', async (req,res) => {
    const input = username.safeParse(req.query.u)
    if (!input.success) return res.json({ available:false, reason:'Use 3–32 letters, numbers, dots, hyphens or underscores.' })
    const taken = await db.prepare('SELECT 1 FROM accounts WHERE username=?').get(input.data)
    res.json(taken ? { available:false, reason:'That username is taken.' } : { available:true })
  })

  router.post('/register', limit, async (req,res) => {
    const input = registration.safeParse(req.body)
    if (!input.success) return error(res,400,'Check your name, username, email, password and profile details.')
    const { username, password, email, ...details } = input.data
    const salt = randomBytes(16).toString('hex')
    const hash = await passwordHash(password,salt)
    const id = randomUUID()
    const inserted = await db.prepare('INSERT INTO accounts (id,username,email,salt,hash,profile) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING')
      .run(id, username, email, salt, hash.toString('hex'), JSON.stringify(details))
    if (!inserted.changes) return error(res,409,'That username or email is already registered.')
    return issue(req, res.status(201), await db.prepare('SELECT * FROM accounts WHERE id=?').get(id))
  })

  router.post('/login', limit, async (req,res) => {
    const input = z.object({ username:z.string().trim().toLowerCase().max(254), password:z.string().max(256) }).safeParse(req.body)
    if (!input.success) return error(res,401,'Incorrect username or password.')
    const row = await db.prepare('SELECT * FROM accounts WHERE username=? OR email=?').get(input.data.username,input.data.username)
    const hash = await passwordHash(input.data.password, row?.salt || '0'.repeat(32))
    if (!row || !timingSafeEqual(hash, Buffer.from(row.hash,'hex'))) return error(res,401,'Incorrect username or password.')
    return issue(req,res,row)
  })

  router.get('/session', async (req,res) => {
    const row = await current(req)
    res.json(row ? workspace(row) : { user:null })
  })
  router.post('/logout', async (req,res) => {
    await revoke(req)
    res.clearCookie(cookie, options)
    res.json({ ok:true })
  })

  router.use(async (req,res,next) => {
    const row = await current(req)
    if (!row || req.body?.accountId !== row.id) return error(res,401,'Session changed. Reload and sign in again.')
    req.account = row
    next()
  })
  router.patch('/profile', async (req,res) => {
    const input = profile.safeParse(req.body)
    if (!input.success) return error(res,400,'Check your profile fields and try again.')
    const row = req.account
    row.profile = JSON.stringify({...JSON.parse(row.profile), ...input.data})
    await db.prepare('UPDATE accounts SET profile=? WHERE id=?').run(row.profile, row.id)
    res.json({user:publicProfile(row)})
  })
  router.put('/projects', async (req,res) => {
    const input = z.object({ projects:z.array(project), revision:z.number().int().nonnegative() }).safeParse(req.body)
    if (!input.success) return error(res,400,'Project data is incomplete.')
    const {projects,revision} = input.data
    const update = await db.prepare('UPDATE accounts SET projects=?, revision=revision+1 WHERE id=? AND revision=?')
      .run(JSON.stringify(projects),req.account.id,revision)
    if (!update.changes) return error(res,409,'Projects changed in another tab. Reload before saving again.')
    res.json({revision:revision+1})
  })
  return {router, close:()=>db.close()}
}
