/**
 * Custom fast-check arbitraries for property-based testing
 */

import fc from 'fast-check'
import type {
  User,
  UserRole,
  Commit,
  CommitClassification,
  Team,
  Sprint,
  SprintStatus,
  Release,
  ReleaseStatus,
  Goal,
  GoalStatus,
  MetricType,
  ComparisonOp,
  Alert,
  AlertType,
  AlertSeverity,
  AlertStatus,
  Review,
  ReviewState,
  TurnaroundClass,
  ShapExplanation,
} from '../types'

/**
 * Arbitrary for UserRole
 */
export const userRoleArbitrary = fc.constantFrom<UserRole>(
  'OWNER',
  'ADMIN',
  'TEAM_LEAD',
  'DEVELOPER',
  'VIEWER'
)

/**
 * Arbitrary for User
 */
export const userArbitrary: fc.Arbitrary<User> = fc.record({
  id: fc.uuid(),
  email: fc.emailAddress(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
  role: userRoleArbitrary,
  createdAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
  updatedAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for CommitClassification
 */
export const commitClassificationArbitrary = fc.constantFrom<CommitClassification>(
  'FEATURE',
  'BUGFIX',
  'REFACTOR',
  'DOCUMENTATION',
  'TEST',
  'CHORE',
  'STYLE',
  'PERFORMANCE'
)

/**
 * Arbitrary for Commit
 */
export const commitArbitrary: fc.Arbitrary<Commit> = fc.record({
  id: fc.uuid(),
  sha: fc.string({ minLength: 40, maxLength: 40 }).map(s => 
    s.split('').map(c => '0123456789abcdef'[c.charCodeAt(0) % 16]).join('')
  ),
  message: fc.string({ minLength: 10, maxLength: 200 }),
  authorEmail: fc.emailAddress(),
  authorName: fc.string({ minLength: 1, maxLength: 50 }),
  developerId: fc.option(fc.uuid(), { nil: undefined }),
  developer: fc.option(userArbitrary, { nil: undefined }),
  repositoryId: fc.uuid(),
  repository: fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    fullName: fc.string({ minLength: 1, maxLength: 100 }),
    url: fc.option(fc.webUrl(), { nil: undefined }),
    isEnabled: fc.boolean(),
    isPrivate: fc.option(fc.boolean(), { nil: undefined }),
    defaultBranch: fc.option(fc.string(), { nil: undefined }),
    lastSyncAt: fc.option(fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()), { nil: undefined }),
  }),
  classification: commitClassificationArbitrary,
  linesAdded: fc.nat({ max: 10000 }),
  linesDeleted: fc.nat({ max: 10000 }),
  churnRatio: fc.float({ min: 0, max: 1 }),
  createdAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for Team
 */
export const teamArbitrary: fc.Arbitrary<Team> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  description: fc.option(fc.string({ maxLength: 200 }), { nil: undefined }),
  organizationId: fc.uuid(),
  leadId: fc.option(fc.uuid(), { nil: undefined }),
  lead: fc.option(userArbitrary, { nil: undefined }),
  memberCount: fc.nat({ max: 100 }),
  avgDqs: fc.float({ min: 0, max: 100 }),
  createdAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for SprintStatus
 */
export const sprintStatusArbitrary = fc.constantFrom<SprintStatus>(
  'PLANNED',
  'ACTIVE',
  'COMPLETED'
)

/**
 * Arbitrary for Sprint
 */
export const sprintArbitrary: fc.Arbitrary<Sprint> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  teamId: fc.uuid(),
  team: teamArbitrary,
  startDate: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
  endDate: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
  status: sprintStatusArbitrary,
  report: fc.option(
    fc.record({
      id: fc.uuid(),
      sprintId: fc.uuid(),
      totalCommits: fc.nat({ max: 1000 }),
      featureCommits: fc.nat({ max: 500 }),
      bugfixCommits: fc.nat({ max: 500 }),
      bugsIntroduced: fc.nat({ max: 100 }),
      bugsFixed: fc.nat({ max: 100 }),
      avgDqs: fc.float({ min: 0, max: 100 }),
      avgCoverage: fc.float({ min: 0, max: 100 }),
      generatedAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
    }),
    { nil: undefined }
  ),
})

/**
 * Arbitrary for ReleaseStatus
 */
export const releaseStatusArbitrary = fc.constantFrom<ReleaseStatus>(
  'PLANNING',
  'IN_PROGRESS',
  'READY',
  'RELEASED'
)

/**
 * Arbitrary for Release
 */
export const releaseArbitrary: fc.Arbitrary<Release> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  version: fc.string({ minLength: 1, maxLength: 20 }),
  description: fc.option(fc.string({ maxLength: 200 }), { nil: undefined }),
  organizationId: fc.uuid(),
  status: releaseStatusArbitrary,
  readinessScore: fc.float({ min: 0, max: 100 }),
  targetDate: fc.option(fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()), { nil: undefined }),
  releasedAt: fc.option(fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()), { nil: undefined }),
  sprints: fc.array(sprintArbitrary, { maxLength: 10 }),
  createdAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for MetricType
 */
export const metricTypeArbitrary = fc.constantFrom<MetricType>(
  'DQS',
  'SQS',
  'COVERAGE',
  'COMMITS',
  'REVIEWS',
  'BUGS_FIXED'
)

/**
 * Arbitrary for ComparisonOp
 */
export const comparisonOpArbitrary = fc.constantFrom<ComparisonOp>('GTE', 'LTE', 'EQ')

/**
 * Arbitrary for GoalStatus
 */
export const goalStatusArbitrary = fc.constantFrom<GoalStatus>(
  'NOT_STARTED',
  'IN_PROGRESS',
  'AT_RISK',
  'ACHIEVED',
  'FAILED'
)

/**
 * Arbitrary for Goal
 */
export const goalArbitrary: fc.Arbitrary<Goal> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  description: fc.option(fc.string({ maxLength: 200 }), { nil: undefined }),
  metricType: metricTypeArbitrary,
  targetValue: fc.float({ min: 0, max: 100 }),
  currentValue: fc.float({ min: 0, max: 100 }),
  comparisonOp: comparisonOpArbitrary,
  status: goalStatusArbitrary,
  progress: fc.float({ min: 0, max: 100 }),
  ownerId: fc.uuid(),
  owner: userArbitrary,
  teamId: fc.option(fc.uuid(), { nil: undefined }),
  team: fc.option(teamArbitrary, { nil: undefined }),
  startDate: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
  endDate: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for AlertType
 */
export const alertTypeArbitrary = fc.constantFrom<AlertType>('ANOMALY', 'THRESHOLD', 'SYSTEM')

/**
 * Arbitrary for AlertSeverity
 */
export const alertSeverityArbitrary = fc.constantFrom<AlertSeverity>(
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL'
)

/**
 * Arbitrary for AlertStatus
 */
export const alertStatusArbitrary = fc.constantFrom<AlertStatus>(
  'OPEN',
  'ACKNOWLEDGED',
  'RESOLVED'
)

/**
 * Arbitrary for Alert
 */
export const alertArbitrary: fc.Arbitrary<Alert> = fc.record({
  id: fc.uuid(),
  type: alertTypeArbitrary,
  severity: alertSeverityArbitrary,
  status: alertStatusArbitrary,
  title: fc.string({ minLength: 1, maxLength: 100 }),
  message: fc.string({ minLength: 10, maxLength: 200 }),
  commitId: fc.option(fc.uuid(), { nil: undefined }),
  commit: fc.option(commitArbitrary, { nil: undefined }),
  acknowledgedBy: fc.option(userArbitrary, { nil: undefined }),
  resolvedBy: fc.option(userArbitrary, { nil: undefined }),
  createdAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for ReviewState
 */
export const reviewStateArbitrary = fc.constantFrom<ReviewState>(
  'APPROVED',
  'CHANGES_REQUESTED',
  'COMMENTED',
  'DISMISSED'
)

/**
 * Arbitrary for TurnaroundClass
 */
export const turnaroundClassArbitrary = fc.constantFrom<TurnaroundClass>(
  'FAST',
  'NORMAL',
  'SLOW'
)

/**
 * Arbitrary for Review
 */
export const reviewArbitrary: fc.Arbitrary<Review> = fc.record({
  id: fc.uuid(),
  pullRequestId: fc.uuid(),
  pullRequestTitle: fc.string({ minLength: 1, maxLength: 100 }),
  reviewerId: fc.uuid(),
  reviewer: userArbitrary,
  state: reviewStateArbitrary,
  turnaroundMinutes: fc.nat({ max: 10080 }), // Max 1 week in minutes
  turnaroundClass: turnaroundClassArbitrary,
  submittedAt: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for ReviewStats
 */
export const reviewStatsArbitrary = fc.record({
  totalReviews: fc.nat({ max: 1000 }),
  approvalRate: fc.float({ min: 0, max: 100, noNaN: true }),
  avgTurnaroundMinutes: fc.nat({ max: 10080 }), // Max 1 week in minutes
  turnaroundDistribution: fc.record({
    FAST: fc.nat({ max: 500 }),
    NORMAL: fc.nat({ max: 500 }),
    SLOW: fc.nat({ max: 500 }),
  }),
})

/**
 * Arbitrary for ShapExplanation
 */
export const shapExplanationArbitrary: fc.Arbitrary<ShapExplanation> = fc.record({
  feature: fc.string({ minLength: 1, maxLength: 50 }),
  value: fc.float({ min: -100, max: 100 }),
  contribution: fc.float({ min: -10, max: 10 }),
})

/**
 * Arbitrary for date range
 */
export const dateRangeArbitrary = fc.record({
  start: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
  end: fc.integer({ min: Date.parse('2020-01-01'), max: Date.parse('2025-12-31') }).map((ts) => new Date(ts).toISOString()),
})

/**
 * Arbitrary for pagination options
 */
export const paginationArbitrary = fc.record({
  page: fc.nat({ max: 100 }),
  pageSize: fc.integer({ min: 10, max: 100 }),
  total: fc.nat({ max: 10000 }),
})
