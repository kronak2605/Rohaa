import assert from 'node:assert/strict'

import {
  verifyUniqueIds
} from '../server/validators/evidenceValidator.js'

const sampleAnalysis = {

  confirmed: [
    {
      id: 'CONF-001'
    }
  ],

  missing: [
    {
      id: 'MISS-001'
    }
  ],

  deliverables: [
    {
      id: 'DEL-001',
      sourceId: 'CONF-001'
    },
    {
      id: 'DEL-002',
      sourceId: 'CONF-001'
    }
  ],

  questions: [
    {
      id: 'Q-001',
      relatedId: 'MISS-001'
    }
  ]
}


// Test 1: Valid unique IDs

assert.doesNotThrow(() => {
  verifyUniqueIds(sampleAnalysis)
})

console.log('Test 1 passed: Unique IDs accepted')


// Test 2: Duplicate IDs within the same category

assert.throws(() => {

  verifyUniqueIds({
    ...sampleAnalysis,

    confirmed: [
      { id: 'CONF-001' },
      { id: 'CONF-001' }
    ]
  })

}, /Duplicate ID/)

console.log('Test 2 passed: Duplicate IDs rejected')


// Test 3: Duplicate IDs across different categories

assert.throws(() => {

  verifyUniqueIds({
    ...sampleAnalysis,

    questions: [
      { id: 'MISS-001' }
    ]
  })

}, /Duplicate ID/)

console.log('Test 3 passed: Cross-category duplicates rejected')


// Test 4: Empty ID

assert.throws(() => {

  verifyUniqueIds({
    confirmed: [
      { id: '   ' }
    ]
  })

}, /Invalid ID/)

console.log('Test 4 passed: Empty ID rejected')


// Test 5: ID with unwanted spaces

assert.throws(() => {

  verifyUniqueIds({
    confirmed: [
      { id: ' CONF-001' }
    ]
  })

}, /Invalid ID/)

console.log('Test 5 passed: Invalid spacing rejected')


console.log('\nAll ID validation tests passed!')