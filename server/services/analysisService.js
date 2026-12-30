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

const responseSchema = z.toJSONSchema(analysisSchema, {
  override: ({ jsonSchema }) => {
    delete jsonSchema.minLength
  }
})

delete responseSchema.$schema


// Main AI analysis function

export const analyzeRequest = async (requestText) => {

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

  const config = {
    systemInstruction: analysisSystemPrompt,
    responseMimeType: 'application/json',
    responseJsonSchema: responseSchema
  }


  // Step 3: Prepare client request

  const prompt = JSON.stringify({
    clientRequest: requestText
  })


  // Step 4: Generate AI response

  const aiResponse = await generateAIResponse(
    prompt,
    config
  )


  // Step 5: Parse JSON response

  let parsedResponse

  try {

    parsedResponse = JSON.parse(aiResponse)

  } catch {

    throw new Error('AI returned invalid JSON')
  }


  // Step 6: Validate response structure using Zod

  const validationResult = analysisSchema.safeParse(
    parsedResponse
  )

  if (!validationResult.success) {

    const error = new Error(
      'AI response failed schema validation'
    )

    error.issues = validationResult.error.issues.map(
      issue => ({
        path: issue.path.join('.'),
        message: issue.message
      })
    )

    throw error
  }


  // Step 7: Evidence, ID and contradiction validation

  const reviewedAnalysis = handleContradictions(
    requestText,
    validationResult.data
  )


  // Step 8: Deliverable and question validation

  const finalAnalysis = validateReferences(
    reviewedAnalysis
  )


  // Step 9: Return final validated analysis

  return finalAnalysis
}