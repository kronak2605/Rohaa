import { z } from 'zod'

export const confirmedSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().min(1),
  category: z.enum([
    'Feature',
    'Deliverable',
    'Responsibility',
    'Constraint',
    'Deadline',
    'Design',
    'Content',
    'Acceptance Criteria',
    'Other'
  ]),
  evidence: z.string().min(1)
})

const unclearSchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  reason: z.string().min(1),
  evidence: z.string().min(1),
  decisionNeeded: z.string().min(1)
})

const missingSchema = z.object({
  id: z.string().min(1),
  decision: z.string().min(1),
  reason: z.string().min(1)
})

const exclusionSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().min(1),
  evidence: z.string().min(1),
  type: z.enum([
    'Excluded',
    'Conditional',
    'Future'
  ])
})

const contradictionSchema = z.object({
  id: z.string().min(1),
  issue: z.string().min(1),
  evidence: z.array(z.string().min(1)).min(2),
  explanation: z.string().min(1),
  question: z.string().min(1)
})

const expectationGapSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().min(1),
  evidence: z.string().min(1),
  interpretationA: z.string().min(1),
  interpretationB: z.string().min(1),
  difference: z.string().min(1),
  question: z.string().min(1)
})

const deliverableSchema = z.object({
  id: z.string().min(1),
  task: z.string().min(1),
  sourceId: z.string().min(1),
  owner: z.enum([
    'Developer',
    'Client',
    'To be confirmed'
  ])
})

const questionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  priority: z.enum([
    'High',
    'Medium',
    'Low'
  ]),
  relatedId: z.string().min(1)
})

const briefSchema = z.object({
  projectOverview: z.string().min(1),
  confirmedScope: z.array(z.string()),
  functionality: z.array(z.string()),
  designStyle: z.string().min(1),
  deadline: z.string().min(1),
  budget: z.string().min(1),
  pageStructure: z.string().min(1),
  clientResponsibilities: z.array(z.string()),
  developerResponsibilities: z.array(z.string()),
  exclusions: z.array(z.string()),
  acceptanceCriteria: z.string().min(1),
  pendingDecisions: z.array(z.string())
})

export const analysisSchema = z.object({
  projectType: z.string().min(1),

  confirmed: z.array(confirmedSchema),

  unclear: z.array(unclearSchema),

  missing: z.array(missingSchema),

  exclusions: z.array(exclusionSchema),

  contradictions: z.array(contradictionSchema),

  expectationGaps: z.array(expectationGapSchema),

  deliverables: z.array(deliverableSchema),

  questions: z.array(questionSchema).max(7),

  brief: briefSchema
})