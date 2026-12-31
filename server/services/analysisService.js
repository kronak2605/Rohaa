import { indexEvidence, normalizeIds, resolveEvidence } from '../validators/evidenceValidator.js'
import { applyResolutions, resolutionsSchema, retainConfirmed, verifiedLinks } from '../validators/replyValidator.js'
import { z } from 'zod'

import { generateAIResponse } from './geminiService.js'

import { analysisSystemPrompt } from '../prompts/analysisPrompt.js'

import { analysisSchema } from '../validators/analysisSchema.js'

import {
  handleContradictions
} from '../validators/contradictionValidator.js'

import {
  validateReferences
} from '../validators/referenceValidator.js'


// Convert Zod schema into Gemini-compatible JSON Schema

const replySchema = analysisSchema.extend({ resolutions: resolutionsSchema })
const updateSchema = replySchema.extend({
  superseded: z.array(z.object({ previousId: z.string().min(1), evidence: z.string().min(1) }))
})

function geminiSchema(schema, sources) {
  const json = z.toJSONSchema(schema, {
    override: ({ jsonSchema }) => {
      delete jsonSchema.minLength
    }
  })
  delete json.$schema
  // Bound the schema size for long message histories.
  if (sources.size <= 100) {
    for (const group of Object.values(json.properties)) {
      const field = group.items?.properties?.evidence
      if (field) (field.items ?? field).enum = [...sources.keys()]
    }
  }
  return json
}

// Main AI analysis function

export const analyzeRequest = async (requestText, replies = [], openItems = [], previousConfirmed = [], analysedReplies = 0) => {

  // Step 1: Validate client input

  if (
    typeof requestText !== 'string' ||
    requestText.trim().length === 0
  ) {
    throw new Error('Client request cannot be empty')
  }

  if (requestText.length > 10000) {
    throw new Error('Client request exceeds 10000 characters')
  }


  // Step 2: Configure Gemini

  const { indexed, sources } = indexEvidence([requestText, ...replies])
  const [clientRequest, ...clientReplies] = indexed
  const previous = previousConfirmed.map((fact, i) => ({
    ...fact, id: 'P' + (i + 1) + '-' + fact.requirement.slice(0, 45).replace(/[^a-z0-9]+/gi, '-')
  }))
  const newSources = new Map(clientReplies.slice(analysedReplies).flat().map(item => [item.id, item.text]))
  const newSourceIds = [...newSources.keys()]
  const conflicts = openItems.filter(item => item.kind === 'contradiction')
  const questions = openItems.filter(item => item.kind !== 'contradiction')
  const base = previous.length ? updateSchema : questions.length ? replySchema : analysisSchema
  // One required answer per conflict. The only possible choices are a
  // source in the new reply or 'open'. Never guess a generated fact ID.
  const decisions = conflicts.map((item, i) => ({ ...item, answerKey: 'conflict' + (i + 1) }))
  const schema = decisions.length ? base.extend({
    conflictAnswers: z.object(Object.fromEntries(decisions.map(item =>
      [item.answerKey, z.enum(['open', ...newSourceIds])])))
  }) : base
  const responseJsonSchema = geminiSchema(schema, sources)
  if (questions.length) {
    responseJsonSchema.properties.resolutions.items.properties.previousId.enum = questions.map(i => i.id)
  } else if (previous.length) {
    responseJsonSchema.properties.resolutions.maxItems = 0
  }
  if (previous.length) {
    const changes = responseJsonSchema.properties.superseded
    changes.items.properties.previousId.enum = previous.map(i => i.id)
    if (newSourceIds.length) {
      changes.items.properties.evidence.enum = newSourceIds
    } else changes.maxItems = 0
  }
  const config = {
    systemInstruction: analysisSystemPrompt,
    responseMimeType: 'application/json',
    responseJsonSchema
  }


  // Step 3: Prepare client request

  const prompt = JSON.stringify({
    clientRequest,
    ...(questions.length ? { openItems: questions } : {}),
    ...(decisions.length ? { conflicts: decisions } : {}),
    ...(previous.length ? { previousConfirmed: previous } : {}),
    ...(replies.length ? { clientReplies, newSourceIds } : {})
  })


  // Retry only invalid generated content, never transport or quota errors.
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await generateAIResponse(prompt, config)
    try {
      const { resolutions = [], superseded = [], conflictAnswers = {}, ...analysis } = schema.parse(JSON.parse(raw))
      normalizeIds(analysis, resolutions)
      resolveEvidence(analysis, sources)
      if (previous.length) retainConfirmed(analysis, previous, superseded, newSources)
      const fresh = replies.slice(analysedReplies)
      const answers = decisions.map(item => ({
        ...item, answer: newSources.get(conflictAnswers[item.answerKey])
      }))
      const reviewed = handleContradictions([requestText, ...replies], analysis, answers)
      const links = verifiedLinks(resolutions, reviewed.confirmed, questions, fresh)
      const result = applyResolutions({ ...reviewed, resolutions: links }, openItems, replies)
      result.brief.confirmedScope = result.confirmed.map(item => item.requirement)
      result.brief.functionality = result.confirmed
        .filter(item => item.category === 'Feature').map(item => item.requirement)
      return validateReferences(result)
    } catch (error) {
      const reason = error instanceof z.ZodError
        ? 'schema ' + error.issues[0].path.join('.')
        : error instanceof SyntaxError ? 'invalid JSON' : 'invalid evidence or IDs'
      console.warn('Analysis validation failed:', reason)
      if (attempt) throw error
      config.systemInstruction += '\nRegenerate the whole response. Check ' + reason +
        '. Use unique IDs, nonempty strings and only provided source IDs.'
    }
  }
}
