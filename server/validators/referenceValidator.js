
export function validateReferences(analysis) {


  const confirmedIds = new Set(
    analysis.confirmed.map(item => item.id)
  )


  const deliverables = analysis.deliverables.filter(task =>
    confirmedIds.has(task.sourceId)
  )


  const openItems = [
    ...analysis.unclear,
    ...analysis.missing,
    ...analysis.contradictions,
    ...analysis.expectationGaps,

    ...analysis.exclusions.filter(
      item => item.type === 'Conditional'
    )
  ]


  const openIds = new Set(
    openItems.map(item => item.id)
  )


  const priority = {
    High: 0,
    Medium: 1,
    Low: 2
  }

  const questions = analysis.questions
    .filter(question =>
      openIds.has(question.relatedId)
    )
    .sort((a, b) =>
      priority[a.priority] - priority[b.priority]
    )


  const tasksFor = owner =>
    deliverables
      .filter(task => task.owner === owner)
      .map(task => task.task)

        // Extract explicitly excluded features

  const explicitExclusions = analysis.exclusions
    .filter(item => item.type === 'Excluded')
    .map(item => item.requirement)

  // Preserve future and conditional features

  const pendingFeatures = analysis.exclusions
    .filter(item =>
      item.type === 'Future' ||
      item.type === 'Conditional'
    )
    .map(item =>
      `${item.type} (unconfirmed): ${item.evidence}`
    )

  // Combine unresolved decisions

  const pendingDecisions = [
    ...new Set([
      ...(analysis.brief.pendingDecisions ?? []),
      ...pendingFeatures
    ])
  ]

   return {
    ...analysis,

    deliverables,

    questions,

    brief: {
      ...analysis.brief,

      exclusions: explicitExclusions,

      pendingDecisions,

      developerResponsibilities:
        tasksFor('Developer'),

      clientResponsibilities:
        tasksFor('Client')
    }
  }
}