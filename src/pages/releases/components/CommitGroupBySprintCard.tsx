import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, GitCommit, Calendar } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Sprint, Commit, CommitClassification } from '@/types'
import { CommitDetailModal } from './CommitDetailModal'

/**
 * Props for the CommitGroupBySprintCard component
 */
interface CommitGroupBySprintCardProps {
  /**
   * ID of the release
   */
  releaseId: string
  /**
   * List of sprints in the release
   */
  sprints: Sprint[]
  /**
   * List of commits to group by sprint
   */
  commits: Commit[]
}

interface GroupedCommits {
  sprintId: string
  sprintName: string
  commits: Commit[]
}

interface ClassificationCount {
  classification: CommitClassification
  count: number
}

// Helper to get classification color
function getClassificationColor(classification: CommitClassification): string {
  switch (classification) {
    case 'FEATURE':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'BUGFIX':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'REFACTOR':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'TEST':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    case 'DOCUMENTATION':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'
    case 'CHORE':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    case 'STYLE':
      return 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400'
    case 'PERFORMANCE':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
  }
}

// Helper to format classification name
function formatClassification(classification: CommitClassification): string {
  return classification.charAt(0) + classification.slice(1).toLowerCase()
}

// Group commits by sprint
function groupCommitsBySprint(sprints: Sprint[], commits: Commit[]): GroupedCommits[] {
  const grouped: GroupedCommits[] = []
  
  // Create a map of sprint IDs to sprint names
  const sprintMap = new Map(sprints.map(s => [s.id, s.name]))
  
  // Group commits by sprint
  const commitsBySprintId = new Map<string, Commit[]>()
  
  commits.forEach(commit => {
    // Find which sprint this commit belongs to based on date
    const commitDate = new Date(commit.createdAt)
    const sprint = sprints.find(s => {
      const start = new Date(s.startDate)
      const end = new Date(s.endDate)
      return commitDate >= start && commitDate <= end
    })
    
    if (sprint) {
      const existing = commitsBySprintId.get(sprint.id) || []
      commitsBySprintId.set(sprint.id, [...existing, commit])
    }
  })
  
  // Convert to array format
  commitsBySprintId.forEach((commits, sprintId) => {
    const sprintName = sprintMap.get(sprintId) || 'Unknown Sprint'
    grouped.push({
      sprintId,
      sprintName,
      commits,
    })
  })
  
  return grouped
}

// Calculate classification distribution
function calculateClassificationDistribution(commits: Commit[]): ClassificationCount[] {
  const counts = new Map<CommitClassification, number>()
  
  commits.forEach(commit => {
    const current = counts.get(commit.classification) || 0
    counts.set(commit.classification, current + 1)
  })
  
  const distribution: ClassificationCount[] = []
  counts.forEach((count, classification) => {
    distribution.push({ classification, count })
  })
  
  // Sort by count descending
  return distribution.sort((a, b) => b.count - a.count)
}

interface SprintGroupProps {
  group: GroupedCommits
  isExpanded: boolean
  onToggle: () => void
  onCommitClick: (commit: Commit) => void
}

function SprintGroup({ group, isExpanded, onToggle, onCommitClick }: SprintGroupProps) {
  const distribution = calculateClassificationDistribution(group.commits)
  
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-expanded={isExpanded}
        aria-controls={`sprint-commits-${group.sprintId}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronUp className="h-5 w-5 text-slate-500" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-500" />
            )}
            <GitCommit className="h-5 w-5 text-slate-500" />
          </div>
          <div className="text-left">
            <h3 className="font-medium text-slate-900 dark:text-slate-100">
              {group.sprintName}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {group.commits.length} {group.commits.length === 1 ? 'commit' : 'commits'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {distribution.slice(0, 3).map(({ classification, count }) => (
            <Badge
              key={classification}
              variant="outline"
              className={cn('text-xs', getClassificationColor(classification))}
            >
              {formatClassification(classification)}: {count}
            </Badge>
          ))}
          {distribution.length > 3 && (
            <Badge variant="outline" className="text-xs">
              +{distribution.length - 3} more
            </Badge>
          )}
        </div>
      </button>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            id={`sprint-commits-${group.sprintId}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 space-y-3 bg-white dark:bg-slate-900">
              {/* Classification Distribution */}
              <div>
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Classification Distribution
                </h4>
                <div className="flex flex-wrap gap-2">
                  {distribution.map(({ classification, count }) => (
                    <Badge
                      key={classification}
                      variant="outline"
                      className={cn('text-xs', getClassificationColor(classification))}
                    >
                      {formatClassification(classification)}: {count}
                    </Badge>
                  ))}
                </div>
              </div>
              
              {/* Commit List */}
              <div>
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Commits
                </h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {group.commits.map(commit => (
                    <button
                      key={commit.id}
                      onClick={() => onCommitClick(commit)}
                      className="w-full flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                    >
                      <Badge
                        variant="outline"
                        className={cn('text-xs mt-0.5', getClassificationColor(commit.classification))}
                      >
                        {formatClassification(commit.classification)}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-900 dark:text-slate-100 font-medium truncate">
                          {commit.message}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>{commit.authorName}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(commit.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          <span>•</span>
                          <span className="text-green-600 dark:text-green-400">
                            +{commit.linesAdded}
                          </span>
                          <span className="text-red-600 dark:text-red-400">
                            -{commit.linesDeleted}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * CommitGroupBySprintCard component groups and displays commits by their associated sprint
 * 
 * Features:
 * - Groups commits by sprint based on commit date
 * - Displays commit count per sprint
 * - Shows classification distribution for each sprint
 * - Expand/collapse functionality for each sprint group
 * - Click to view commit details in modal
 * - Empty state for releases without commits
 * 
 * @example
 * ```tsx
 * <CommitGroupBySprintCard 
 *   releaseId="release-123"
 *   sprints={sprintsList}
 *   commits={commitsList}
 * />
 * ```
 */
export function CommitGroupBySprintCard({ sprints, commits }: CommitGroupBySprintCardProps) {
  const [expandedSprints, setExpandedSprints] = useState<Set<string>>(new Set())
  const [selectedCommit, setSelectedCommit] = useState<Commit | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  const groupedCommits = groupCommitsBySprint(sprints, commits)
  
  const toggleSprint = (sprintId: string) => {
    setExpandedSprints(prev => {
      const next = new Set(prev)
      if (next.has(sprintId)) {
        next.delete(sprintId)
      } else {
        next.add(sprintId)
      }
      return next
    })
  }
  
  const handleCommitClick = (commit: Commit) => {
    setSelectedCommit(commit)
    setIsModalOpen(true)
  }
  
  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedCommit(null)
  }
  
  const totalCommits = commits.length
  const totalClassifications = new Set(commits.map(c => c.classification)).size
  
  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Commits by Sprint</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {totalCommits} total commits across {groupedCommits.length} sprints
              </p>
            </div>
            <Badge variant="outline" className="text-sm">
              {totalClassifications} types
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent>
          {groupedCommits.length === 0 ? (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              <GitCommit className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No commits found for this release</p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedCommits.map(group => (
                <SprintGroup
                  key={group.sprintId}
                  group={group}
                  isExpanded={expandedSprints.has(group.sprintId)}
                  onToggle={() => toggleSprint(group.sprintId)}
                  onCommitClick={handleCommitClick}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      <CommitDetailModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        commit={selectedCommit}
      />
    </>
  )
}
