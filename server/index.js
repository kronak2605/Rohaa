import { connectPostgres, postgresStore } from './services/postgres.js'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createAuthRouter } from './routes/authRoutes.js'
import express from 'express'
import dotenv from 'dotenv'
import process from 'node:process'

import { analysisLimit } from './services/analysisLimit.js'
import analysisRoutes from './routes/analysisRoutes.js'

dotenv.config()

const app = express()

const hosted = process.env.VERCEL === '1'
const production = hosted || process.env.NODE_ENV === 'production'
const frontend = join(import.meta.dirname, '..', 'dist')
if (production) {
  if (!hosted && !existsSync(join(frontend, 'index.html'))) throw new Error('Build the frontend with npm run build first.')
  if (!process.env.GEMINI_API_KEY?.trim() || !process.env.GEMINI_MODEL?.trim()) {
    throw new Error('Configure GEMINI_API_KEY and GEMINI_MODEL on the server.')
  }
  if (!process.env.DATABASE_URL && process.env.RAILWAY_PROJECT_ID && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
    throw new Error('Attach a persistent Railway volume before starting Rohaa.')
  }
}

const PORT = Number(process.env.PORT) || 5000

// Account data stays outside the Vite root and source tree.
const storage = process.env.RAILWAY_VOLUME_MOUNT_PATH || process.env.ROHAA_DATA_DIR ||
  join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'share'), 'Rohaa')
if (hosted && !process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL')
const pool = process.env.DATABASE_URL ? connectPostgres(process.env.DATABASE_URL) : null
if (!pool) mkdirSync(storage, { recursive: true, mode: 0o700 })
const auth = createAuthRouter(pool ? postgresStore(pool) : join(storage, 'accounts.sqlite'), production)
app.use('/api/auth', auth.router)

// Middleware

app.use(express.json({
  limit: '100kb'
}))

// Analysis routes

app.post('/api/analyze', analysisLimit(pool, hosted))
app.use('/api', analysisRoutes)

// Handle invalid JSON and oversized requests

app.use((error, req, res, next) => {

  if (error.type === 'entity.too.large') {

    return res.status(413).json({
      error: 'Request body too large.'
    })

  }

  if (error.type === 'entity.parse.failed') {

    return res.status(400).json({
      error: 'Invalid JSON.'
    })

  }

  return next(error)
})

// Serve the built UI and cookie-based API from one origin.
if (production && !hosted) {
  app.use(express.static(frontend))
} else if (!production) {
  app.get('/', (req, res) => res.json({ message: 'Welcome to Rohaa API', version: '1.0.0' }))
}

// Health check endpoint

app.get('/api/health', (req, res) => {

  res.status(200).json({
    success: true,
    message: 'Rohaa backend is running',
    status: 'healthy',
    supportsReplies: true,
    indexedEvidence: true,
    preservesConfirmed: true,
    resolvesContradictions: true,
    timestamp: new Date().toISOString()
  })

})

export default app

if (!hosted) {
  app.listen(PORT, () => {
    console.log(`Rohaa server running on http://localhost:${PORT}`)
  })
}
