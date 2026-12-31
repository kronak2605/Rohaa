import {
  verifyQuotes,
  verifyUniqueIds
} from './evidenceValidator.js'

// Detect page counts such as "three pages" or "4-page"

const countPattern =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -]+(?:separate\s+)?pages?\b/i

// Detect page count related conflicts

const countIssue =
  /\b(?:page count|number of pages|how many pages|total pages)\b/i

const tentative = /\b(?:maybe|might|perhaps|possibly|considering|not sure|undecided|could|if|either|or)\b|\?/i
const negativeLayout = /\b(?:don't|not|extra|additional|more|another)\b/i

// Guard explicit page lists even if the model misses the numeric mismatch.
// Keep quotes as exact slices of one client message, never reconstructed text.
function pageListConflict(input) {
  const messages = Array.isArray(input) ? input : [input]
  const numbers = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
  const list = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -]+(?:separate\s+)?pages?\b(?:\s+website\b)?\s*(?:including\b|namely\b|:|—|,)\s*:?\s*([^.!?;\n]+)/gi
  let conflict, answer
  for (const [index, message] of messages.entries()) {
    if (answer && message.split(/(?<=[.!?])\s+|\n/).some(text =>
      countPattern.test(text) && !tentative.test(text) && !negativeLayout.test(text))) {
      // A later layout revision takes precedence over a previously settled count.
      answer = undefined
    }
    if (conflict && index > 0) {
      const merged = message.split(/(?<=[.!?])\s+|\n/).find(text =>
        /\b(?:merge|combine|together|share|same page)\b/i.test(text) &&
        conflict.names.filter(name => text.toLowerCase().includes(name.toLowerCase())).length === 2)
      if (merged && !tentative.test(merged) && !negativeLayout.test(merged) && conflict.count === conflict.names.length - 1) {
        answer = { evidence: merged.trim(), structure: conflict.count + ' pages. ' + merged.trim() }
        conflict = undefined
      }
    }
    if (conflict && index > 0) {
      const sentence = message.split(/(?<=[.!?])\s+|\n/).find(text => countPattern.test(text))
      if (sentence && !tentative.test(sentence) && !negativeLayout.test(sentence)) {
        const count = sentence.match(countPattern)[0].split(/[ -]/)[0].toLowerCase()
        const total = Number(count) || numbers.indexOf(count)
        const named = conflict.names.filter(name => sentence.toLowerCase().includes(name.toLowerCase()))
        if (total === conflict.names.length && (named.length === total ||
            (!named.length && !/\b(?:including|namely|for)\b|:/i.test(sentence)))) {
          answer = { evidence: sentence.trim(), structure: total + ' separate pages: ' + conflict.names.join(', ') }
          conflict = undefined
        }
      }
    }
    for (const match of message.matchAll(list)) {
      const count = Number(match[1]) || numbers.indexOf(match[1].toLowerCase())
      // A comma alone may introduce a new clause.
      const countText = match[0].match(/^[\s\S]*?\bpages?\b/i)[0]
      const commaOnly = /^\s*(?:website\s*)?,/i.test(match[0].slice(countText.length))
      const raw = match[2].trim()
      const names = raw.split(/,\s*(?:and\s+)?|\s+and\s+/i).map(name => name.trim())
      if (names.some(name => !name || name.split(/\s+/).length > 4)) continue
      const sentence = message.slice(0, match.index).split(/[.!?;\n]/).pop() + match[0] +
        (message[match.index + match[0].length] || '')
      if (conflict && index > 0 && !tentative.test(sentence) && !negativeLayout.test(sentence) &&
          !commaOnly && names.length === count &&
          new Set(names.map(name => name.toLowerCase())).size === count) {
        answer = { evidence: match[0], structure: count + ' separate pages: ' + names.join(', ') }
        conflict = undefined
      } else if (!commaOnly && new Set(names.map(name => name.toLowerCase())).size > count) {
        answer = undefined
        conflict = { count, names, evidence: [countText, raw] }
      }
    }
  }
  return { conflict, answer }
}

function addPageConflict(result, conflict) {
  const ids = new Set(Object.values(result).filter(Array.isArray).flat().map(item => item.id))
  const unique = prefix => {
    let n = 1
    while (ids.has(prefix + n)) n++
    return prefix + n
  }
  const question = 'Which pages should be combined, or should all ' + conflict.names.length + ' be separate?'
  const id = unique('page-conflict-')
  result.contradictions.push({
    id, issue: 'Page count mismatch', evidence: conflict.evidence,
    explanation: 'The request specifies ' + conflict.count + ' pages but lists ' + conflict.names.length + ' names.',
    question
  })
  result.questions.unshift({ id: unique('page-question-'), relatedId: id, priority: 'High', question })
  result.questions = result.questions.slice(0, 7)
}

const pageIssue = text =>
  countIssue.test(text) || /\bpages?\b/i.test(text) && /\b(?:list|separate|combine\w*|mismatch|count|number|structure|many|total)\b/i.test(text)

const pageConflictItem = item =>
  pageIssue(item.issue + ' ' + item.question) || item.evidence.some(q => countPattern.test(q))

const sameConflict = (item, prior) => item.issue === prior.subject ||
  item.question === prior.question ||
  prior.evidence.every(quote => item.evidence.some(text => text.includes(quote) || quote.includes(text)))

function reconcileConflicts(result, decisions, answer) {
  const closed = new Set()
  const answered = new Set()
  for (const prior of decisions) {
    const matching = result.contradictions.filter(item => sameConflict(item, prior))
    const page = pageConflictItem({ ...prior, issue: prior.subject })
    const quote = prior.answer
    const definite = quote && !tentative.test(quote)
    if ((answer && page) || (definite && !page)) {
      if (!page && !result.confirmed.some(item => item.evidence === quote)) {
        result.confirmed.push({ id: 'decision-' + prior.answerKey,
          category: 'Constraint', requirement: quote, evidence: quote })
      }
      answered.add(prior.question)
      answered.add(prior.subject)
      for (const item of matching) closed.add(item.id)
    } else if (!matching.length && !(page && result.contradictions.some(pageConflictItem))) {
      // Omission by the model is not proof that a client answered.
      const id = 'pending-' + result.contradictions.length
      result.contradictions.push({ id, issue: prior.subject, evidence: prior.evidence,
        explanation: prior.decision, question: prior.question })
      result.questions.unshift({ id: 'ask-' + id, relatedId: id, priority: 'High', question: prior.question })
    }
  }

  if (answer) {
    for (const item of result.contradictions) if (pageConflictItem(item)) closed.add(item.id)
    const structure = answer.structure
    result.brief.pageStructure = structure
    const fact = result.confirmed.find(item =>
      (countPattern.test(item.requirement) || /\b(?:pages?|combine|merge)\b/i.test(item.requirement)) &&
      (answer.evidence.includes(item.evidence) || item.evidence.includes(answer.evidence) ||
       countPattern.test(item.requirement)))
    if (fact) {
      fact.requirement = structure
      fact.evidence = answer.evidence
    } else {
      result.confirmed.push({ id: 'page-decision', category: 'Deliverable',
        requirement: structure, evidence: answer.evidence })
    }
  }
  result.contradictions = result.contradictions.filter(item => {
    if (!closed.has(item.id)) return true
    answered.add(item.question)
    answered.add(item.issue)
    return false
  })
  const stale = text => answered.has(text) || (answer && pageIssue(text))
  result.questions = result.questions.filter(q => !closed.has(q.relatedId) && !stale(q.question)).slice(0, 7)
  result.brief.pendingDecisions = result.brief.pendingDecisions.filter(text => !stale(text))
  if (answer || decisions.length) result.brief.confirmedScope = result.confirmed.map(item => item.requirement)
}

export function handleContradictions(requestText, analysis, decisions = []) {

  // Step 1: Verify supporting evidence

  verifyQuotes(requestText, analysis)

  // Step 2: Validate unique IDs

  verifyUniqueIds(analysis)

  // Step 3: Preserve original AI response

  const result = structuredClone(analysis)

  const state = pageListConflict(requestText)
  // Other valid layouts may use a different list or wording.
  const pageDecision = decisions.find(item => item.answer &&
    pageConflictItem({ ...item, issue: item.subject }) &&
    !tentative.test(item.answer) && /\b(?:pages?|combine|merge|separate|sections?)\b/i.test(item.answer))
  const answer = state.answer || (pageDecision && {
    evidence: pageDecision.answer, structure: pageDecision.answer
  })
  const listConflict = answer ? undefined : state.conflict
  reconcileConflicts(result, decisions, answer)
  verifyQuotes(requestText, result)
  verifyUniqueIds(result)
  const { contradictions, brief } = result
  if (listConflict && !contradictions.some(pageConflictItem)) {
    addPageConflict(result, listConflict)
  }

  // Step 4: Return early if no contradictions exist

  if (!contradictions.length) {
    return result
  }

  // Step 5: Collect disputed evidence

  const disputedQuotes = new Set(
    contradictions.flatMap(c => c.evidence)
  )

  // Step 6: Identify page count conflicts

  const pageConflict = contradictions.some(pageConflictItem)

  const disputedCount = text =>
    pageConflict && (countPattern.test(text) ||
      (listConflict && listConflict.names.filter(name =>
        text.toLowerCase().includes(name.toLowerCase())).length > 1) ||
      (listConflict && /\bpages?\b/i.test(text) && listConflict.names.some(name =>
        text.toLowerCase().includes(name.toLowerCase()))))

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
    if (disputedCount(brief.acceptanceCriteria || '')) brief.acceptanceCriteria = 'To be confirmed'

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