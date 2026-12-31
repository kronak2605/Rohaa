// The model chooses source IDs. Only the server supplies the quoted text.
export function indexEvidence(messages) {
  const sources = new Map()
  const indexed = messages.map(message => {
    const fragments = message.split(/\r?\n+|(?<=[.!?;])\s+|\s+(?=but\b|including\b)/i)
    return fragments.map(text => text.trim()).filter(Boolean).map(text => {
      const id = 'S' + (sources.size + 1)
      sources.set(id, text)
      return { id, text }
    })
  })
  return { indexed, sources }
}

export function resolveEvidence(analysis, sources) {
  const resolve = id => {
    if (!sources.has(id)) throw new Error('Unknown evidence source')
    return sources.get(id)
  }
  for (const items of Object.values(analysis)) {
    if (!Array.isArray(items)) continue
    for (const item of items) {
      if (!item.evidence) continue
      item.evidence = Array.isArray(item.evidence)
        ? item.evidence.map(resolve)
        : resolve(item.evidence)
    }
  }
}

const hasExactQuote = (requestText, evidence) => {
  return (
    typeof evidence === 'string' &&
    evidence.trim().length > 0 &&
    (Array.isArray(requestText) ? requestText : [requestText])
      .some(message => message.includes(evidence))
  )
}

export const verifyQuotes = (requestText, analysis) => {

  const groups = [
    'confirmed',
    'unclear',
    'exclusions',
    'expectationGaps',
    'contradictions'
  ]

  for (const group of groups) {

    for (const item of analysis[group]) {

      const quotes = group === 'contradictions'
        ? item.evidence
        : [item.evidence]

      const isValid = quotes.every(quote =>
        hasExactQuote(requestText, quote)
      )

      if (!isValid) {
        throw new Error(
          `Unverified evidence for ${item.id}`
        )
      }
    }
  }

  return analysis
}

export const verifyUniqueIds = (analysis) => {

  const seen = new Map()

  for (const [group, items] of Object.entries(analysis)) {

    if (!Array.isArray(items)) {
      continue
    }

    for (const [index, item] of items.entries()) {

      const id = item.id

      const location = `${group}[${index}]`

      // Check for invalid IDs

      if (
        typeof id !== 'string' ||
        !id.trim() ||
        id !== id.trim()
      ) {
        throw new Error(
          `Invalid ID at ${location}`
        )
      }

      // Check for duplicate IDs

      if (seen.has(id)) {
        throw new Error(
          `Duplicate ID ${id} at ${seen.get(id)} and ${location}`
        )
      }

      // Store the ID and its location

      seen.set(id, location)
    }
  }

  return analysis
}
// Gemini can reuse a label across groups. Resolve references within their
// allowed target groups before assigning unique IDs. Drop ambiguous links.
export function normalizeIds(analysis, links) {
  const facts = new Map()
  const issues = new Map()
  const groups = {
    confirmed: 'C', unclear: 'U', missing: 'M', exclusions: 'E',
    contradictions: 'X', expectationGaps: 'G', deliverables: 'D', questions: 'Q'
  }
  for (const [group, prefix] of Object.entries(groups)) {
    analysis[group].forEach((item, i) => {
      const original = item.id
      item.id = prefix + (i + 1)
      if (group === 'questions' || group === 'deliverables') return
      const ids = group === 'confirmed' ? facts : issues
      ids.set(original, ids.has(original) ? null : item.id)
    })
  }
  for (const task of analysis.deliverables) {
    if (facts.has(task.sourceId)) task.sourceId = facts.get(task.sourceId)
    else if (!task.sourceId.startsWith('P')) task.sourceId = null
  }
  for (const q of analysis.questions) q.relatedId = issues.get(q.relatedId)
  for (const link of links) link.confirmedId = facts.get(link.confirmedId)
}
