import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeIds, verifyUniqueIds } from '../server/validators/evidenceValidator.js'
import { applyResolutions, retainConfirmed, verifiedLinks } from '../server/validators/replyValidator.js'
import { validateReferences } from '../server/validators/referenceValidator.js'

const context = [
  { id: 'U1', kind:'unclear', subject:'Booking', decision:'Choose booking method', question:'How do guests book?' },
  { id: 'M1', kind:'missing', subject:'Budget', decision:'Budget', question:'What is the budget?' },
]
const replies = ['Use WhatsApp. Budget is ₹30,000.']
const analysis = {
  confirmed: [
    { id:'C1', evidence:'Use WhatsApp.', requirement:'WhatsApp booking' },
    { id:'C2', evidence:'Budget is ₹30,000.', requirement:'₹30,000 budget' },
  ],
  resolutions: [
    { previousId:'U1', confirmedId:'C1' },
    { previousId:'M1', confirmedId:'C2' },
  ],
  unclear:[{id:'U2',term:'Booking'}],
  missing:[{id:'M2',decision:'Budget'}, {id:'M3',decision:'Deadline'}],
  questions:[
    {relatedId:'U2',question:'How do guests book?'},
    {relatedId:'M2',question:'What is the budget?'},
    {relatedId:'M3',question:'When is launch?'},
  ],
  brief:{pendingDecisions:['Budget','Choose booking method','Deadline']},
  expectationGaps:[],contradictions:[],deliverables:[],exclusions:[],
}

test('clear replies remove stale open items and leave unrelated questions intact', () => {
  const result = validateReferences(applyResolutions(analysis, context, replies))
  assert.deepEqual([result.confirmed.length, result.unclear.length, result.missing.length], [2,0,1])
  assert.deepEqual(result.questions.map(q => q.question), ['When is launch?'])
  assert.deepEqual(result.brief.pendingDecisions, ['Deadline'])
  assert.deepEqual(result.brief.confirmedScope,['WhatsApp booking','₹30,000 budget'])
})
test('no resolution without a matching reply quote or valid references', () => {
  assert.throws(() => applyResolutions(analysis, context, ['Maybe.']), /Unverified/)
  assert.throws(() => applyResolutions(analysis, [], replies), /Unverified/)
  assert.throws(() => applyResolutions({...analysis, confirmed:[]}, context, replies), /Unverified/)
})
test('unresolved questions remain when no links are provided', () => {
  const result = applyResolutions({...analysis, resolutions:[]}, context, replies)
  assert.equal(result.unclear.length, 1)
  assert.equal(result.missing.length, 2)
})

test('a source ID used as a question ID cannot invalidate valid reply links', () => {
  const bad = { previousId: 'S3', confirmedId: 'C1' }
  const links = verifiedLinks([bad, ...analysis.resolutions], analysis.confirmed, context, replies)
  assert.deepEqual(links, analysis.resolutions)
  assert.deepEqual(verifiedLinks(links, analysis.confirmed, context, ['Unrelated reply.']), [])
})

test('keeps omitted facts and replaces only the budget cited by the new reply', () => {
  const previous = [
    { id:'P1', requirement:'Menu browsing', evidence:'Browse menus and book.' },
    { id:'P2', requirement:'Budget $500', evidence:'Budget is $500.' }
  ]
  const sources = new Map([['S3', 'Change budget to $800.']])
  const data = { confirmed:[{ id:'C1', requirement:'Budget $800', evidence:sources.get('S3') }], deliverables:[] }
  retainConfirmed(data, previous, [
    { previousId:'P1', evidence:'S3' }, { previousId:'P2', evidence:'S3' }
  ], sources)
  assert.deepEqual(data.confirmed.map(i => i.requirement), ['Menu browsing','Budget $800'])
  assert.throws(() => retainConfirmed(data, previous, [{previousId:'P1', evidence:'S1'}], sources))
})

test('a second reply preserves separate facts from one source without duplicates', () => {
  const previous = [
    { id:'P1', requirement:'Menu browsing', evidence:'Browse menus and book.' },
    { id:'P2', requirement:'Booking', evidence:'Browse menus and book.' }
  ]
  const data = { confirmed:[{ id:'C1', requirement:'Include a menu', evidence:previous[0].evidence }],
    deliverables:[{ sourceId:'C1' }] }
  retainConfirmed(data, previous, [], new Map([['S4','Use blue.']]))
  assert.deepEqual(data.confirmed, previous)
  assert.equal(data.deliverables[0].sourceId, 'P1')
})

test('repeated labels across groups preserve unambiguous task and question references', () => {
  const data = structuredClone(analysis)
  const links = data.resolutions
  delete data.resolutions
  data.confirmed[0].id = data.unclear[0].id
  links[0].confirmedId = data.confirmed[0].id
  data.deliverables = [{ id:'C2', sourceId:data.confirmed[0].id }]
  normalizeIds(data, links)
  verifyUniqueIds(data)
  assert.equal(data.questions[0].relatedId, data.unclear[0].id)
  assert.equal(data.deliverables[0].sourceId, data.confirmed[0].id)
  assert.equal(links[0].confirmedId, data.confirmed[0].id)
})
