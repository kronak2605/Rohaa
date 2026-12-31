import { z } from 'zod'

export const openItemsSchema = z.array(z.object({
  id: z.string().trim().min(1),
  kind: z.enum(['unclear', 'missing', 'contradiction']),
  evidence: z.array(z.string().trim().min(1)).min(2).optional(),
  subject: z.string().trim().min(1),
  decision: z.string(),
  question: z.string()
}).refine(item => item.kind !== 'contradiction' || Boolean(item.evidence)))

export const resolutionsSchema = z.array(z.object({
  previousId: z.string().min(1),
  confirmedId: z.string().min(1)
}))

const key = text => text?.trim().toLowerCase().replace(/[.?!]+$/, '')

// A bad optional link cannot close a question or invalidate other verified facts.
export function verifiedLinks(links, confirmed, openItems, replies) {
  return links.filter(link => {
    const fact = confirmed.find(item => item.id === link.confirmedId)
    return openItems.some(item => item.id === link.previousId) &&
      fact && replies.some(text => text.includes(fact.evidence))
  })
}

// A valid source ID alone is insufficient: adjacent facts can share a quote.
// Require topic overlap with the individual requirement, not its entire source.
function topics(text) {
  const ignored = new Set('the this that our will must should shall have has need needs want with and for from website site project client developer now instead change update please include provide build feature use using only not longer required'.split(' '))
  return new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length > 2 && !ignored.has(word))
    .map(word => word.replace(/s$/, '')))
}

export function retainConfirmed(analysis, previous, superseded, newSources) {
  const removed = new Set()
  for (const change of superseded) {
    const fact = previous.find(item => item.id === change.previousId)
    const correction = newSources.get(change.evidence)
    if (!fact || !correction) throw new Error('Invalid correction reference')
    const subject = topics(fact.requirement)
    if (![...topics(correction)].some(word => subject.has(word))) continue
    removed.add(change.previousId)
  }

  const kept = previous.filter(item => !removed.has(item.id))
  // A model can repeat an existing fact. Preserve links to its original ID.
  const aliases = new Map()
  const fresh = new Set(newSources.values())
  const additions = analysis.confirmed.filter(item => {
    const match = kept.find(old => key(old.requirement) === key(item.requirement) ||
      (!fresh.has(item.evidence) && old.evidence === item.evidence))
    if (!match) return true
    aliases.set(item.id, match.id)
    return false
  })
  analysis.confirmed = [...kept, ...additions]
  for (const task of analysis.deliverables) {
    task.sourceId = aliases.get(task.sourceId) ?? task.sourceId
  }
}

// Run after quote, ID and conflict validation, before reference validation.
export function applyResolutions(analysis, openItems, replies) {
  const { resolutions = [], ...result } = analysis
  if (!resolutions.length) return result
  const resolved = new Set()
  const answered = new Set()
  for (const link of resolutions) {
    const prior = openItems.find(item => item.id === link.previousId)
    const fact = result.confirmed.find(item => item.id === link.confirmedId)
    if (!prior || !fact || !replies.some(text => text.includes(fact.evidence))) {
      throw new Error('Unverified reply resolution')
    }
    resolved.add(key(prior.subject))
    for (const text of [prior.question, prior.decision, prior.subject]) {
      if (text) answered.add(key(text))
    }
  }

  const remove = item => resolved.has(key(item.term || item.decision))
    || (item.decisionNeeded && answered.has(key(item.decisionNeeded)))
  result.unclear = result.unclear.filter(item => !remove(item))
  result.missing = result.missing.filter(item => !remove(item))
  result.questions = result.questions.filter(item => !answered.has(key(item.question)))
  result.brief = {
    ...result.brief,
    confirmedScope: [...new Set(result.confirmed.map(item => item.requirement))],
    pendingDecisions: result.brief.pendingDecisions.filter(text => !answered.has(key(text)))
  }
  return result
}
