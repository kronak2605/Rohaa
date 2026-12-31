import { confirmedSchema } from '../validators/analysisSchema.js'
import { openItemsSchema } from '../validators/replyValidator.js'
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

  const replies = req.body.replies === undefined ? [] : req.body.replies
  if (!Array.isArray(replies) || replies.some(text =>
    typeof text !== 'string' || !text.trim() || text.length > 10000
  ) || replies.reduce((size, text) => size + text.length, requestText.length) > 40000) {
    return res.status(400).json({ error: 'Invalid client message history.' })
  }

  const context = openItemsSchema.safeParse(req.body.openItems ?? [])
  if (!context.success || (!replies.length && context.data.length)) {
    return res.status(400).json({ error: 'Invalid open questions.' })
  }

  const previous = confirmedSchema.array().safeParse(req.body.previousConfirmed ?? [])
  const count = req.body.analysedReplies ?? 0
  if (!previous.success || !Number.isInteger(count) || count < 0 || count > replies.length ||
      (previous.data.length && !replies.length)) {
    return res.status(400).json({ error: 'Invalid previous brief.' })
  }
  const history = [requestText, ...replies.slice(0, count)]
  const quotes = [...previous.data.map(item => item.evidence),
    ...context.data.flatMap(item => item.evidence || [])]
  if (quotes.some(quote => !history.some(text => text.includes(quote)))) {
    return res.status(400).json({ error: 'Previous evidence does not match message history.' })
  }

  try {

    // Execute our complete AI analysis pipeline

    const analysis = await analyzeRequest(requestText, replies, context.data, previous.data, count)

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