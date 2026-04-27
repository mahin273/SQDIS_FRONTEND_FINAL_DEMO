// User types
export interface User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export type UserRole = 'OWNER' | 'ADMIN' | 'TEAM_LEAD' | 'DEVELOPER' | 'VIEWER'

// Organization types
export interface Organization {
  id: string
  name: string
  slug: string
  createdAt: string
  updatedAt: string
  role?: UserRole // User's role in this organization
}

export interface OrganizationMember {
  id: string
  userId: string
  organizationId: string
  role: UserRole
  user: User
  joinedAt: string
}

export interface Invitation {
  id: string
  organizationId: string
  email: string
  token: string
  expiresAt: string
  acceptedAt?: string
  createdAt: string
  organization?: Organization // Optional relation if backend returns it
}

// Team types
export interface Team {
  id: string
  name: string
  description?: string
  organizationId: string
  leadId?: string
  lead?: User
  memberCount: number
  avgDqs: number
  createdAt: string
}

export interface TeamMember {
  id: string
  userId: string
  teamId: string
  user: User
  joinedAt: string
}

// Project types
export interface Project {
  id: string
  name: string
  description?: string
  organizationId: string
  sqs: number
  repositoryCount: number
  createdAt: string
}

// Repository types
export interface Repository {
  id: string
  // GitHub numeric ID
  githubId?: number
  name: string
  fullName: string
  url?: string
  isEnabled: boolean
  isPrivate?: boolean
  defaultBranch?: string
  lastSyncAt?: string
}

// Commit types
export interface Commit {
  id: string
  sha: string
  message: string
  authorEmail: string
  authorName: string
  developerId?: string
  developer?: User
  repositoryId: string
  repository: Repository
  classification: CommitClassification
  linesAdded: number
  linesDeleted: number
  churnRatio: number
  createdAt: string
}

export type CommitClassification =
  | 'FEATURE'
  | 'BUGFIX'
  | 'REFACTOR'
  | 'DOCUMENTATION'
  | 'TEST'
  | 'CHORE'
  | 'STYLE'
  | 'PERFORMANCE'

// Score types
export interface DQSScore {
  id: string
  developerId: string
  score: number
  modelVersion: string
  explanation: ShapExplanation[]
  calculatedAt: string
}

export interface SQSScore {
  id: string
  projectId: string
  score: number
  modelVersion: string
  riskyModules: RiskyModule[]
  recommendations: string[]
  calculatedAt: string
}

export interface ShapExplanation {
  feature: string
  value: number
  contribution: number
}

export interface RiskyModule {
  path: string
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH'
  score: number
  reasons: string[]
}

// Review types
export interface Review {
  id: string
  pullRequestId: string
  pullRequestTitle: string
  reviewerId: string
  reviewer: User
  state: ReviewState
  turnaroundMinutes: number
  turnaroundClass: TurnaroundClass
  submittedAt: string
}

export type ReviewState = 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED'
export type TurnaroundClass = 'FAST' | 'NORMAL' | 'SLOW'

// Sprint types
export interface Sprint {
  id: string
  name: string
  teamId: string
  team: Team
  startDate: string
  endDate: string
  status: SprintStatus
  report?: SprintReport
}

export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED'

export interface SprintReport {
  id: string
  sprintId: string
  totalCommits: number
  featureCommits: number
  bugfixCommits: number
  bugsIntroduced: number
  bugsFixed: number
  avgDqs: number
  avgCoverage: number
  generatedAt: string
}

// Release types
export interface Release {
  id: string
  name: string
  version: string
  description?: string
  organizationId: string
  status: ReleaseStatus
  readinessScore: number
  targetDate?: string
  releasedAt?: string
  sprints: Sprint[]
  createdAt: string
}

export type ReleaseStatus = 'PLANNING' | 'IN_PROGRESS' | 'READY' | 'RELEASED'

// Goal types
export interface Goal {
  id: string
  title: string
  description?: string
  metricType: MetricType
  targetValue: number
  currentValue: number
  comparisonOp: ComparisonOp
  status: GoalStatus
  progress: number
  ownerId: string
  owner: User
  teamId?: string
  team?: Team
  startDate: string
  endDate: string
}

export type MetricType = 'DQS' | 'SQS' | 'COVERAGE' | 'COMMITS' | 'REVIEWS' | 'BUGS_FIXED'
export type ComparisonOp = 'GTE' | 'LTE' | 'EQ'
export type GoalStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'AT_RISK' | 'ACHIEVED' | 'FAILED'

// Alert types
export interface Alert {
  id: string
  type: AlertType
  severity: AlertSeverity
  status: AlertStatus
  title: string
  message: string
  commitId?: string
  commit?: Commit
  acknowledgedBy?: User
  resolvedBy?: User
  createdAt: string
}

export type AlertType = 'ANOMALY' | 'THRESHOLD' | 'SYSTEM'
export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'

// Notification types
export interface Notification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
}

// API Response types (frontend-level generic)
export interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ApiError {
  message: string
  statusCode: number
  error?: string
}

// Auth types
export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  email: string
  password: string
  name: string
}

// Audit Log types
export type AuditAction =
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'PERMISSION_CHECK'
  | 'ROLE_CHANGE'
  | 'EXPORT'
  | 'SESSION_EXPIRED'
  | 'SESSION_REVOKED'

export type AuditSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface AuditLog {
  id: string
  userId: string
  organizationId: string
  action: AuditAction
  resourceType: string
  resourceId?: string
  metadata?: Record<string, any>
  granted?: boolean
  requiredRole?: UserRole
  userRole?: UserRole
  timestamp: string
  ipAddress?: string
  userAgent?: string
  entryHash: string
  previousEntryHash?: string
  severity?: AuditSeverity
  user?: User
}

export interface AuditLogFilters {
  userId?: string
  organizationId?: string
  action?: AuditAction | AuditAction[]
  resourceType?: string
  resourceId?: string
  startDate?: string
  endDate?: string
  severity?: AuditSeverity
  searchText?: string
}

export interface PaginationOptions {
  page: number
  pageSize: number
  sortBy?: 'timestamp'
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedAuditLogs {
  data: AuditLog[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// Audit Analytics Types
export interface ActionCountsByType {
  [action: string]: number
}

export interface UserActivitySummary {
  userId: string
  userName: string
  actionCount: number
  lastActivity: string
}

export interface FailedPermissionSummary {
  userId: string
  userName: string
  failedAttempts: number
  mostCommonAction: string
  lastAttempt: string
}

export interface TimelineDataPoint {
  timestamp: string
  actionCount: number
  actionBreakdown: ActionCountsByType
}

export interface ResourceAccessSummary {
  resourceType: string
  resourceId: string
  accessCount: number
  uniqueUsers: number
}

export interface AuditAnalyticsData {
  actionCounts: ActionCountsByType
  activeUsers: UserActivitySummary[]
  failedPermissions: FailedPermissionSummary[]
  timeline: TimelineDataPoint[]
  topResources: ResourceAccessSummary[]
}

// Audit Export Types
export type ExportFormat = 'CSV' | 'JSON'

export type ExportStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export interface ExportResult {
  exportId: string
  status: ExportStatus
  estimatedRecords: number
  downloadUrl?: string
  expiresAt?: string
}

export interface ExportStatusResponse {
  exportId: string
  status: ExportStatus
  progress: number
  totalRecords: number
  processedRecords: number
  downloadUrl?: string
  expiresAt?: string
  error?: string
}
