import test from 'node:test'
import assert from 'node:assert/strict'
import { validateReferences } from '../server/validators/referenceValidator.js'
import { handleContradictions } from '../server/validators/contradictionValidator.js'

const task = (id, sourceId, owner = 'Developer') => ({ id, sourceId, owner, task: id })
const ask = (relatedId, priority = 'Medium') => ({
  id: 'Q-' + relatedId, relatedId, priority, question: 'Clarify ' + relatedId
})

// Reduced fixtures for reference checks. Zod tests cover the full shape.
const sample = {
  confirmed: [{ id: 'C1' }, { id: 'C2' }],
  unclear: [{ id: 'U1' }],
  missing: [{ id: 'M1' }],
  contradictions: [{ id: 'X1' }],
  expectationGaps: [{ id: 'G1' }],
  exclusions: [
    { id: 'E1', type: 'Excluded' },
    { id: 'E2', type: 'Future' },
    { id: 'E3', type: 'Conditional' }
  ],
  deliverables: [task('Build', 'C1'), task('Test', 'C1'), task('Photos', 'C2', 'Client')],
  questions: [ask('U1', 'Low'), ask('G1'), ask('X1', 'High'), ask('M1'), ask('E3')],
  brief: { developerResponsibilities: ['Old task'], clientResponsibilities: [] }
}

test('keeps multiple tasks with the same confirmed source', () => {
  assert.deepEqual(validateReferences(sample).deliverables, sample.deliverables)
})

test('removes missing, unconfirmed, excluded and unknown sources', () => {
  const bad = ['M1','U1','E1','E2','E3','X1','G1','unknown'].map(id => task('D-' + id, id))
  const result = validateReferences({ ...sample, deliverables: bad })
  assert.deepEqual(result.deliverables, [])
  assert.deepEqual(result.brief.developerResponsibilities, [])
})

test('rebuilds responsibilities without assigning unowned tasks', () => {
  const result = validateReferences({
    ...sample, deliverables: [...sample.deliverables, task('TBD', 'C1', 'To be confirmed')]
  })
  assert.deepEqual(result.brief.developerResponsibilities, ['Build', 'Test'])
  assert.deepEqual(result.brief.clientResponsibilities, ['Photos'])
  assert.equal(result.deliverables.length, 4)
})

test('keeps open questions in priority order and preserves input', () => {
  const before = structuredClone(sample)
  const result = validateReferences(sample)
  assert.deepEqual(result.questions.map(q => q.relatedId), ['X1','G1','M1','E3','U1'])
  assert.deepEqual(sample, before)
})

test('drops questions about confirmed, excluded, deferred or unknown items', () => {
  const questions = ['C1','E1','E2','unknown'].map(id => ask(id))
  assert.deepEqual(validateReferences({ ...sample, questions }).questions, [])
})

test('removes a question when its decision becomes confirmed', () => {
  const resolved = { ...sample, unclear: [], confirmed: [...sample.confirmed, { id: 'U1' }] }
  assert.equal(validateReferences(resolved).questions.some(q => q.relatedId === 'U1'), false)
})

test('after conflict handling, keeps the page question and drops the task', () => {
  const text = 'Three pages including Home, Menu, About and Contact.'
  const analysis = {
    projectType: 'Website',
    confirmed: [{ id: 'C1', requirement: 'Build four pages', evidence: text }],
    missing: [], unclear: [], exclusions: [], expectationGaps: [],
    contradictions: [{ id: 'X1', issue: 'Page count', evidence: ['Three pages', 'Home, Menu, About and Contact'], question: 'Which sections share a page?' }],
    deliverables: [task('Build site', 'C1')],
    questions: [ask('X1', 'High')],
    brief: { projectOverview: 'Restaurant website', pendingDecisions: [] }
  }
  const result = validateReferences(handleContradictions(text, analysis))
  assert.deepEqual(result.deliverables, [])
  assert.deepEqual(result.questions, analysis.questions)
  assert.equal(result.brief.pageStructure, 'To be confirmed')
})
