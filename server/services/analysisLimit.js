import { createHash } from 'node:crypto'
import { isIP } from 'node:net'

const limit = 10
const windowMs = 60000
const createTable = `CREATE TABLE IF NOT EXISTS rohaa.analysis_limits (
  client text PRIMARY KEY, expires bigint NOT NULL, hits integer NOT NULL
)`

// The conditional upsert serializes concurrent callers across function instances.
const consume = `INSERT INTO rohaa.analysis_limits AS bucket (client, expires, hits)
  VALUES ($1, $2, 1)
  ON CONFLICT (client) DO UPDATE SET
    hits = CASE WHEN bucket.expires <= $3 THEN 1 ELSE bucket.hits + 1 END,
    expires = EXCLUDED.expires
  WHERE bucket.expires <= $3 OR bucket.hits < $4
  RETURNING hits`

export function analysisLimit(pool, hosted, clock = Date.now) {
  const local = new Map()
  let ready
  let cleanupAt = 0
  return async (req, res, next) => {
    const forwarded = hosted && req.get('x-vercel-forwarded-for')?.split(',')[0].trim()
    const ip = forwarded && isIP(forwarded) ? forwarded : req.ip
    const key = createHash('sha256').update(ip || 'unknown').digest('hex')
    const now = clock()
    const expires = now - now % windowMs + windowMs
    let allowed
    try {
      if (pool) {
        ready ??= pool.query(createTable).catch(err => { ready = null; throw err })
        await ready
        if (now >= cleanupAt) {
          cleanupAt = expires
          await pool.query('DELETE FROM rohaa.analysis_limits WHERE expires <= $1', [now])
        }
        const result = await pool.query(consume, [key, expires, now, limit])
        allowed = result.rows.length > 0
      } else {
        if (now >= cleanupAt) {
          local.clear()
          cleanupAt = expires
        }
        const hits = local.get(key) || 0
        allowed = hits < limit
        if (allowed) local.set(key, hits + 1)
      }
    } catch {
      console.error('Analysis rate limit store unavailable')
      return res.status(503).json({ error: 'Analysis temporarily unavailable.' })
    }
    if (allowed) return next()
    res.set('Retry-After', String(Math.max(1, Math.ceil((expires - now) / 1000))))
    res.set('Cache-Control', 'no-store')
    return res.status(429).json({ error: 'Analysis limit reached.' })
  }
}
