import test from 'node:test'
import assert from 'node:assert/strict'
import { handleContradictions } from '../server/validators/contradictionValidator.js'

const pages = 'I want three pages including Home, Menu, About and Contact.'
const ordering = 'Customers should be able to order food online.'
const photos = 'I will provide all the food photographs.'
const request = [pages, ordering, photos].join(' ')
const question = 'Which sections should share a page?'

// A reduced fixture for this validator. Full response shape is checked by Zod separately.
const sample = {
  projectType: 'Restaurant website',
  confirmed: [
    { id: 'C1', requirement: 'Build four pages', evidence: pages, category: 'Feature' },
    { id: 'C2', requirement: 'Online ordering', evidence: ordering, category: 'Feature' },
    { id: 'C3', requirement: 'Client supplies photos', evidence: photos, category: 'Responsibility' }
  ],
  unclear: [], missing: [], exclusions: [], expectationGaps: [],
  contradictions: [{
    id: 'X1', issue: 'Mismatched page count requirement',
    evidence: [pages, 'Home, Menu, About and Contact'], question
  }],
  deliverables: [
    { id: 'D1', sourceId: 'C1', task: 'Build four pages', owner: 'Developer' },
    { id: 'D2', sourceId: 'C2', task: 'Enable ordering', owner: 'Developer' },
    { id: 'D3', sourceId: 'C3', task: 'Supply photos', owner: 'Client' }
  ],
  questions: [{ id: 'Q1', relatedId: 'X1', question }],
  brief: {
    pageStructure: 'Four pages (pending confirmation)',
    confirmedScope: ['Home Page', 'Menu Page', 'About Page', 'Contact Page'],
    projectOverview: 'Build a four-page restaurant website',
    developerResponsibilities: ['Build four pages'], pendingDecisions: []
  }
}

test('withholds disputed work while preserving unrelated tasks', () => {
  const result = handleContradictions(request, sample)
  assert.deepEqual(result.confirmed.map(c => c.id), ['C2', 'C3'])
  assert.deepEqual(result.deliverables.map(d => d.id), ['D2', 'D3'])
  assert.deepEqual(result.brief.clientResponsibilities, ['Supply photos'])
})

test('removes the guessed layout from the brief', () => {
  const { brief } = handleContradictions(request, sample)
  assert.equal(brief.pageStructure, 'To be confirmed')
  assert.doesNotMatch(JSON.stringify(brief), /four[ -]page|Home Page/i)
})

test('preserves the conflict and its question without mutating the input', () => {
  const before = structuredClone(sample)
  const result = handleContradictions(request, sample)
  assert.deepEqual(result.contradictions, sample.contradictions)
  assert.deepEqual(result.questions, sample.questions)
  assert.ok(result.brief.pendingDecisions.includes(question))
  assert.deepEqual(before, sample)
})

test('accepts an explicit four-page request without a conflict', () => {
  const clear = structuredClone(sample)
  clear.contradictions = []
  clear.questions = []
  clear.confirmed[0].evidence = 'Build four pages.'
  clear.brief.pageStructure = 'Four pages'
  const text = request.replace(pages, clear.confirmed[0].evidence)
  assert.deepEqual(handleContradictions(text, clear), clear)
})

test('handles shorter quotes and numeric page counts', () => {
  const short = structuredClone(sample)
  short.contradictions[0].evidence[0] = 'three pages'
  short.confirmed[0].requirement = 'Build a 4-page website'
  assert.equal(handleContradictions(request, short).confirmed.length, 2)
})

test('rejects fabricated conflict evidence before filtering', () => {
  const bad = structuredClone(sample)
  bad.contradictions[0].evidence[0] = 'six pages'
  assert.throws(() => handleContradictions(request, bad), /Unverified evidence/)
})
