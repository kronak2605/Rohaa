import { analyzeRequest } from '../services/analysisService.js'

export async function analyzeController(req, res) {

  // Prevent caching of client information

  res.set('Cache-Control', 'no-store')

  // Check request content type

  if (!req.is('application/json')) {
    return res.status(415).json({
      error: 'Send application/json.'
    })
  }

  // Extract client request

  const requestText = req.body?.requestText

  // Validate empty or invalid input

  if (
    typeof requestText !== 'string' ||
    !requestText.trim()
  ) {
    return res.status(400).json({
      error: 'Enter a client request.'
    })
  }

  // Validate maximum input length

  if (requestText.length > 10000) {
    return res.status(400).json({
      error: 'Use at most 10,000 characters.'
    })
  }

  try {

    // Execute our complete AI analysis pipeline

    const analysis = await analyzeRequest(requestText)

    // Return validated analysis

    return res.status(200).json(analysis)

  } catch (error) {

    // Handle temporary AI service failures

    if ([429, 503].includes(error.status)) {

      return res.status(503).json({
        error: 'Analysis is busy. Try again shortly.'
      })

    }

    // Handle invalid AI output or processing failure

    return res.status(502).json({
      error: 'Could not generate a verified brief. Please retry.'
    })
  }
}