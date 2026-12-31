import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeSkills, roles, suggestedSkills } from '../src/services/skills.js'

test('Add handles custom skills, comma lists and casing without duplicates', () => {
  const selected = mergeSkills(['React'], 'react,  My Tool , FIGMA, my tool,  ')
  assert.deepEqual(selected, ['React', 'My Tool', 'Figma'])
  assert.deepEqual(mergeSkills([], 'react'), ['React'])
  assert.deepEqual(mergeSkills(selected, '  '), selected)
})

test('suggestions change for all eight roles and exclude selected skills', () => {
  const selected = ['React', 'Figma', 'My Tool']
  const lists = roles.map(role => suggestedSkills(role, selected))
  assert.equal(new Set(lists.map(list => list.join(','))).size, 8)
  assert.ok(lists.every(list => list.every(tag => !selected.includes(tag))))
  assert.ok(suggestedSkills('Full-stack developer', selected).includes('Node.js'))
  assert.ok(suggestedSkills('UI/UX designer', selected).includes('Prototyping'))
  assert.deepEqual(selected, ['React', 'Figma', 'My Tool'])
})
