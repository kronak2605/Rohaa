import { GoogleGenAI } from '@google/genai'
import 'dotenv/config'
import process from 'node:process'

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,

  httpOptions: {
    retryOptions: {
      attempts: 3,
      initialDelay: 1,
      maxDelay: 4,
      expBase: 2
    }
  }
})

export const generateAIResponse = async (
  prompt,
  config = {}
) => {

  try {

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL,
      contents: prompt,
      config
    })

    if (!response.text) {
      throw new Error('Gemini returned an empty response')
    }

    return response.text

  } catch (error) {

    console.error(
      'Gemini request failed. Status:',
      error.status || 'Unknown'
    )

    throw error
  }
}