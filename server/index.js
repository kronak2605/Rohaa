import express from 'express'
import dotenv from 'dotenv'
import process from 'node:process'

dotenv.config()

const app = express()

const PORT = Number(process.env.PORT) || 5000

app.use(express.json({ limit: '100kb' }))

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Rohaa API',
    version: '1.0.0'
  })
})

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Rohaa backend is running',
    status: 'healthy',
    timestamp: new Date().toISOString()
  })
})

app.listen(PORT, () => {
  console.log(`Rohaa server running on http://localhost:${PORT}`)
})