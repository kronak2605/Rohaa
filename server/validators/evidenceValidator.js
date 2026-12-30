const hasExactQuote = (requestText, evidence) => {
  return (
    typeof evidence === 'string' &&
    evidence.trim().length > 0 &&
    requestText.includes(evidence)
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