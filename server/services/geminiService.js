import { GoogleGenAI } from '@google/genai'
import 'dotenv/config'
import process from 'node:process'

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
})

export const generateAIResponse = async (prompt) => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt
  })

  if (!response.text) {
    throw new Error('Gemini returned an empty response')
  }

  return response.text
}