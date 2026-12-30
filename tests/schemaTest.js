import { analysisSchema } from '../server/validators/analysisSchema.js'
import assert from 'node:assert/strict'

const sampleAnalysis = {
  projectType: 'Restaurant website',

  confirmed: [
    {
      id: 'C1',
      requirement: 'Online ordering',
      category: 'Feature',
      evidence: 'Customers can order online'
    }
  ],

  unclear: [],
  missing: [],
  exclusions: [],
  contradictions: [],
  expectationGaps: [],

  deliverables: [
    {
      id: 'D1',
      task: 'Implement online ordering',
      sourceId: 'C1',
      owner: 'To be confirmed'
    }
  ],

  questions: [],

  brief: {
    projectOverview: 'Restaurant website',
    confirmedScope: ['Online ordering'],
    functionality: ['Online ordering'],
    designStyle: 'To be confirmed',
    deadline: 'To be confirmed',
    budget: 'To be confirmed',
    pageStructure: 'To be confirmed',
    clientResponsibilities: [],
    developerResponsibilities: [],
    exclusions: [],
    acceptanceCriteria: 'To be confirmed',
    pendingDecisions: []
  }
}

const validResult = analysisSchema.safeParse(sampleAnalysis)

assert.equal(validResult.success, true)

console.log('Test 1 passed: Valid response accepted')

const invalidResult = analysisSchema.safeParse({
  ...sampleAnalysis,
  confirmed: 'Online ordering'
})

assert.equal(invalidResult.success, false)

console.log('Test 2 passed: Invalid response rejected')

const missingEvidence = analysisSchema.safeParse({
  ...sampleAnalysis,
  confirmed: [
    {
      id: 'C1',
      requirement: 'Online ordering',
      category: 'Feature',
      evidence: ''
    }
  ]
})

assert.equal(missingEvidence.success, false)

console.log('Test 3 passed: Empty evidence rejected')

console.log('All schema tests passed!')