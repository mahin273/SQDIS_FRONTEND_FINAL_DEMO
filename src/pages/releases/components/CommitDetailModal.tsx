import { Modal, Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import { 
  GitCommit, 
  Calendar, 
  User, 
  Mail, 
  FileCode, 
  ExternalLink,
  Hash,
  Database
} from 'lucide-react'
import type { Commit, CommitClassification } from '@/types'

interface CommitDetailModalProps {
  isOpen: boolean
  onClose: () => void
  commit: Commit | null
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

// Helper to format date
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Helper to generate GitHub commit URL
function getGitHubCommitUrl(repository: { url?: string }, sha: string): string | null {
  if (!repository.url) return null
  
  // Convert git URL to GitHub web URL
  // Example: https://github.com/owner/repo.git -> https://github.com/owner/repo/commit/sha
  const url = repository.url.replace(/\.git$/, '')
  return `${url}/commit/${sha}`
}

export function CommitDetailModal({ isOpen, onClose, commit }: CommitDetailModalProps) {
  if (!commit) return null
  
  const githubUrl = getGitHubCommitUrl(commit.repository, commit.sha)
  const totalLines = commit.linesAdded + commit.linesDeleted
  
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Commit Details"
      size="lg"
    >
      <div className="space-y-6">
        {/* Commit Message */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
            <GitCommit className="h-4 w-4" />
            Message
          </h3>
          <p className="text-base text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
            {commit.message}
          </p>
        </div>
        
        {/* Classification Badge */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Classification
          </h3>
          <Badge
            variant="outline"
            className={cn('text-sm px-3 py-1', getClassificationColor(commit.classification))}
          >
            {formatClassification(commit.classification)}
          </Badge>
        </div>
        
        {/* Author Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <User className="h-4 w-4" />
              Author
            </h3>
            <p className="text-sm text-slate-900 dark:text-slate-100">
              {commit.authorName}
            </p>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email
            </h3>
            <p className="text-sm text-slate-900 dark:text-slate-100 truncate">
              {commit.authorEmail}
            </p>
          </div>
        </div>
        
        {/* Commit Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <Hash className="h-4 w-4" />
              SHA
            </h3>
            <p className="text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/50 p-2 rounded truncate">
              {commit.sha}
            </p>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Date
            </h3>
            <p className="text-sm text-slate-900 dark:text-slate-100">
              {formatDate(commit.createdAt)}
            </p>
          </div>
        </div>
        
        {/* Repository */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
            <Database className="h-4 w-4" />
            Repository
          </h3>
          <p className="text-sm text-slate-900 dark:text-slate-100">
            {commit.repository.name}
          </p>
        </div>
        
        {/* Code Changes */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
            <FileCode className="h-4 w-4" />
            Code Changes
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Lines Added</p>
              <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                +{commit.linesAdded}
              </p>
            </div>
            
            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Lines Deleted</p>
              <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                -{commit.linesDeleted}
              </p>
            </div>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Total Changes</p>
              <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                {totalLines}
              </p>
            </div>
          </div>
        </div>
        
        {/* Churn Ratio */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Churn Ratio
          </h3>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-full rounded-full transition-all"
                style={{ width: `${Math.min(commit.churnRatio * 100, 100)}%` }}
              />
            </div>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 min-w-[3rem] text-right">
              {(commit.churnRatio * 100).toFixed(1)}%
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ratio of deleted lines to total lines changed
          </p>
        </div>
        
        {/* GitHub Link */}
        {githubUrl && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              View on GitHub
            </a>
          </div>
        )}
      </div>
    </Modal>
  )
}
