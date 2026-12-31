import assert from 'node:assert/strict'
import test from 'node:test'
import { indexEvidence, resolveEvidence, verifyQuotes } from '../server/validators/evidenceValidator.js'

const requestText =
  'I want three pages including Home, Menu, About and Contact.'

const analysis = {
  confirmed: [
    {
      id: 'CONF-001',
      evidence: 'three pages'
    }
  ],

  unclear: [],

  exclusions: [],

  expectationGaps: [],

  contradictions: [
    {
      id: 'CONT-001',
      evidence: [
        'three pages',
        'Home, Menu, About and Contact'
      ]
    }
  ]
}

// Test 1: Valid evidence

assert.doesNotThrow(() => {
  verifyQuotes(requestText, analysis)
})

console.log('Test 1 passed: Valid evidence accepted')

// Test 2: Fabricated evidence

analysis.confirmed[0].evidence = 'four pages'

assert.throws(() => {
  verifyQuotes(requestText, analysis)
}, /CONF-001/)

console.log('Test 2 passed: Fabricated evidence rejected')

// Test 3: Empty evidence

analysis.confirmed[0].evidence = '   '

assert.throws(() => {
  verifyQuotes(requestText, analysis)
}, /CONF-001/)

console.log('Test 3 passed: Empty evidence rejected')

// Test 4: Invalid contradiction evidence

analysis.confirmed[0].evidence = 'three pages'

analysis.contradictions[0].evidence[1] =
  'Home, Shop, About'

assert.throws(() => {
  verifyQuotes(requestText, analysis)
}, /CONT-001/)

console.log('Test 4 passed: Invalid contradiction evidence rejected')

console.log('\nAll evidence verification tests passed!')
test('source IDs restore exact quotes from the request and reply', () => {
  const messages = ['The website should be mobile-friendly and fast.', 'Yes, by Friday.']
  const { sources } = indexEvidence(messages)
  const result = {
    confirmed: [{ evidence: 'S2' }], unclear: [{ evidence: 'S1' }],
    exclusions: [], expectationGaps: [], contradictions: [{ evidence: ['S1', 'S2'] }]
  }
  resolveEvidence(result, sources)
  assert.equal(result.unclear[0].evidence, messages[0])
  assert.equal(result.confirmed[0].evidence, messages[1])
  assert.deepEqual(result.contradictions[0].evidence, messages)
  verifyQuotes(messages, result)
})

test('rejects invented sources and abbreviated quotes', () => {
  const { sources } = indexEvidence(['The website should be mobile-friendly and fast.'])
  for (const evidence of ['S42', 'The website should be ... fast.']) {
    assert.throws(() => resolveEvidence({ unclear: [{ evidence }] }, sources), /Unknown evidence/)
  }
})
