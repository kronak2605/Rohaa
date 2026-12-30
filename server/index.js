import express from 'express'
import dotenv from 'dotenv'
import process from 'node:process'

import analysisRoutes from './routes/analysisRoutes.js'

dotenv.config()

const app = express()

const PORT = Number(process.env.PORT) || 5000

// Middleware

app.use(express.json({
  limit: '100kb'
}))

// Analysis routes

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

// Root endpoint

app.get('/', (req, res) => {

  res.json({
    message: 'Welcome to Rohaa API',
    version: '1.0.0'
  })

})

// Health check endpoint

app.get('/api/health', (req, res) => {

  res.status(200).json({
    success: true,
    message: 'Rohaa backend is running',
    status: 'healthy',
    timestamp: new Date().toISOString()
  })

})

// Start server

app.listen(PORT, () => {

  console.log(`Rohaa server running on http://localhost:${PORT}`)

})