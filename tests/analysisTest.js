import { analyzeRequest } from '../server/services/analysisService.js'
import process from 'node:process'

const clientRequest = `
Hey, I need a modern restaurant website.

I want three pages including Home, Menu, About and Contact.

Customers should be able to order food online.

I don't want online payments right now.

Maybe we can add delivery tracking later.

I will provide all the food photographs.

Please make the website simple and professional.

I need it ASAP.
`

const testAnalysis = async () => {
  try {
    console.log('Starting Rohaa AI analysis...\n')

    const startTime = Date.now()

    const result = await analyzeRequest(clientRequest)

    const endTime = Date.now()

    console.log('Analysis generated successfully!\n')

    console.log(JSON.stringify(result, null, 2))

    console.log('\n========== ANALYSIS SUMMARY ==========')

    console.log('Project type:', result.projectType)

    console.log('Confirmed:', result.confirmed.length)

    console.log('Unclear:', result.unclear.length)

    console.log('Missing:', result.missing.length)

    console.log('Exclusions:', result.exclusions.length)

    console.log('Contradictions:', result.contradictions.length)

    console.log('Expectation gaps:', result.expectationGaps.length)

    console.log('Deliverables:', result.deliverables.length)

    console.log('Questions:', result.questions.length)

    console.log(
      'Processing time:',
      (endTime - startTime) / 1000,
      'seconds'
    )

  } catch (error) {
    console.error('Analysis failed')

    console.error('Status:', error.status || 'Unknown')

    if (error.issues) {
      console.error('Validation issues:', error.issues)
    } else if (!error.status) {
      console.error('Error:', error.message)
    }

    process.exitCode = 1
  }
}

testAnalysis()