import {
  verifyQuotes,
  verifyUniqueIds
} from './evidenceValidator.js'

// Detect page counts such as "three pages" or "4-page"

const countPattern =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -]+pages?\b/i

// Detect page count related conflicts

const countIssue =
  /\b(?:page count|number of pages|how many pages|total pages)\b/i

export function handleContradictions(requestText, analysis) {

  // Step 1: Verify supporting evidence

  verifyQuotes(requestText, analysis)

  // Step 2: Validate unique IDs

  verifyUniqueIds(analysis)

  // Step 3: Preserve original AI response

  const result = structuredClone(analysis)

  const { contradictions, brief } = result

  // Step 4: Return early if no contradictions exist

  if (!contradictions.length) {
    return result
  }

  // Step 5: Collect disputed evidence

  const disputedQuotes = new Set(
    contradictions.flatMap(c => c.evidence)
  )

  // Step 6: Identify page count conflicts

  const pageConflict = contradictions.some(c =>
    countIssue.test(c.issue + ' ' + c.question) ||
    c.evidence.some(quote => countPattern.test(quote))
  )

  const disputedCount = text =>
    pageConflict && countPattern.test(text)

  // Store disputed requirement IDs

  const heldIds = new Set()

  // Step 7: Remove disputed requirements

  result.confirmed = result.confirmed.filter(item => {

    const disputed =
      disputedQuotes.has(item.evidence) ||
      disputedCount(item.requirement) ||
      disputedCount(item.evidence)

    if (disputed) {
      heldIds.add(item.id)
    }

    return !disputed
  })

  // Step 8: Remove affected deliverables

  result.deliverables = result.deliverables.filter(task =>
    !heldIds.has(task.sourceId) &&
    !disputedCount(task.task)
  )

  // Step 9: Rebuild confirmed scope

  brief.confirmedScope = result.confirmed.map(
    item => item.requirement
  )

  // Step 10: Rebuild confirmed functionality

  brief.functionality = result.confirmed
    .filter(item => item.category === 'Feature')
    .map(item => item.requirement)

  // Step 11: Rebuild responsibilities

  const tasksFor = owner =>
    result.deliverables
      .filter(task => task.owner === owner)
      .map(task => task.task)

  brief.developerResponsibilities =
    tasksFor('Developer')

  brief.clientResponsibilities =
    tasksFor('Client')

  // Step 12: Handle page count conflicts

  if (pageConflict) {

    brief.pageStructure = 'To be confirmed'

    if (disputedCount(brief.projectOverview)) {
      brief.projectOverview = result.projectType
    }
  }

  // Step 13: Preserve unresolved decisions

  brief.pendingDecisions = [
    ...new Set([
      ...brief.pendingDecisions,
      ...contradictions.map(c => c.question)
    ])
  ]

  // Step 14: Return corrected analysis

  return result
}