import { generateAIResponse } from '../server/services/geminiService.js'

const testGemini = async () => {
  try {
    console.log('Connecting to Gemini AI...')

    const result = await generateAIResponse(
      'Explain what a project brief is in exactly two sentences.'
    )

    console.log('Gemini connected successfully!')
    console.log(result)

  } catch (error) {
    console.error('Gemini connection failed')
    console.error('Status:', error.status || 'Unknown')
  }
}

testGemini()