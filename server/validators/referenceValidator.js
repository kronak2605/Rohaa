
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


  return {
    ...analysis,

    deliverables,

    questions,

    brief: {
      ...analysis.brief,

      developerResponsibilities:
        tasksFor('Developer'),

      clientResponsibilities:
        tasksFor('Client')
    }
  }
}