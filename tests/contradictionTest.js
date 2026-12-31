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


test('catches a missing page conflict without relying on the model', () => {
  const input = structuredClone(sample)
  input.contradictions = []
  input.questions = []
  input.confirmed[0].requirement = 'Create Home, Menu, About and Contact pages'
  input.deliverables[0].task = 'Develop mobile-friendly home page'
  const result = handleContradictions([request], input)
  assert.equal(result.contradictions.length, 1)
  assert.ok(result.contradictions[0].evidence.every(text => request.includes(text)))
  assert.equal(result.questions[0].relatedId, result.contradictions[0].id)
  assert.deepEqual(result.deliverables.map(item => item.id), ['D2','D3'])
  assert.equal(result.brief.pageStructure, 'To be confirmed')
})

test('explicit corrected list resolves the mismatch but an unrelated reply does not', () => {
  const correction = 'Correction: please build four separate pages, Home, Menu, About and Contact.'
  const input = structuredClone(sample)
  input.contradictions = []
  input.questions = []
  assert.equal(handleContradictions([request, 'Use green.'], input).contradictions.length, 1)
  input.confirmed[0].evidence = correction
  assert.equal(handleContradictions([request, correction], input).contradictions.length, 0)
})

test('checks hyphenated page counts before a website page list', () => {
  const text = 'A three-page website including Home, Menu, About Us and Contact.'
  const result = handleContradictions(text, {
    ...sample, confirmed: [], deliverables: [], contradictions: [], questions: []
  })
  assert.deepEqual(result.contradictions[0].evidence, ['three-page', 'Home, Menu, About Us and Contact'])
})

test('a corrected page count clears stale AI findings and confirms the sourced layout once', () => {
  const reply = 'Please use four separate pages including Home, Menu, About and Contact.'
  const input = structuredClone(sample)
  input.brief.pendingDecisions = [question, 'Hosting']
  const result = handleContradictions([request, reply], input)
  assert.deepEqual(result.contradictions, [])
  assert.deepEqual(result.questions, [])
  assert.deepEqual(result.brief.pendingDecisions, ['Hosting'])
  assert.equal(result.brief.pageStructure, '4 separate pages: Home, Menu, About, Contact')
  assert.equal(result.confirmed.length, 3)
  assert.equal(result.confirmed[0].evidence, reply)
  assert.ok(result.brief.confirmedScope.includes(result.brief.pageStructure))
  const next = handleContradictions([request, reply, 'Use blue.'], result)
  assert.deepEqual(next.confirmed, result.confirmed)
})

test('accepts a clear page merge or count but keeps tentative answers open', () => {
  for (const reply of ['Use 4 pages.', 'Combine About and Contact on the same page.']) {
    const result = handleContradictions([request, reply], sample)
    assert.equal(result.contradictions.length, 0)
    assert.ok(result.confirmed.some(item => item.evidence === reply))
  }
  for (const reply of ['Maybe use four pages.', 'Maybe four pages including Home, Menu, About and Contact.', 'Can we have four pages?', 'Use green.']) {
    const result = handleContradictions([request, reply], sample)
    assert.equal(result.contradictions.length, 1)
    assert.equal(result.brief.pageStructure, 'To be confirmed')
  }
})

test('a client choice settles only the answered conflict and keeps the reply as evidence', () => {
  const reply = 'No online ordering.'
  const negative = 'Do not accept any orders.'
  const prior = { answerKey:'conflict1', subject:'Ordering', question:'Accept orders?',
    decision:'Choose ordering method', evidence:[ordering, negative] }
  const input = structuredClone(sample)
  input.confirmed = input.confirmed.filter(item => item.id !== 'C2')
  input.contradictions.push({ id:'X2', issue:prior.subject, question:prior.question, evidence:prior.evidence })
  input.questions.push({ id:'Q2', relatedId:'X2', question:prior.question })
  input.brief.pendingDecisions = [prior.question]
  const history = [request + ' ' + negative, reply]
  const result = handleContradictions(history, input, [{ ...prior, answer:reply }])
  assert.deepEqual(result.contradictions.map(item => item.id), ['X1'])
  assert.deepEqual(result.questions.map(item => item.id), ['Q1'])
  assert.ok(result.confirmed.some(item => item.requirement === reply && item.evidence === reply))
  assert.ok(!result.brief.pendingDecisions.includes(prior.question))
  assert.throws(() => handleContradictions(history, input, [{ ...prior, answer:'Invented choice.' }]), /Unverified/)
  const unresolved = handleContradictions(history, sample, [prior])
  assert.equal(unresolved.contradictions.length, 2)
})
