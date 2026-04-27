import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FolderKanban,
  Plus,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  GitBranch,
  Loader2,
  Trash2,
  MoreVertical,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown, Modal } from '@/components/ui'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'
import type { Project } from '@/types'
import { projectsService } from '@/services'
import { useOrganizationStore } from '@/stores/organizationStore'
import { ProtectedButton, Protected } from '@/rbac/components'

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

// Extended project type
type ExtendedProject = Project & { trend?: number; teamCount?: number; commits?: number }

type SortField = 'name' | 'sqs' | 'repositoryCount' | 'commits'
type SortDirection = 'asc' | 'desc'

interface CreateProjectFormData {
  name: string
  description: string
}


function ProjectCard({ project, onDelete }: { project: ExtendedProject; onDelete: (id: string) => void }) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onDelete(project.id)
    setShowDeleteConfirm(false)
  }

  return (
    <>
      <Card hover className="h-full relative">
        <Link to={`/projects/${project.id}`} className="block">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg">
                  <FolderKanban className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {project.name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {project.repositoryCount} {project.repositoryCount === 1 ? 'repository' : 'repositories'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  <GitBranch className="h-3 w-3" />
                  {project.teamCount} {project.teamCount === 1 ? 'team' : 'teams'}
                </div>
                <Dropdown
                  trigger={
                    <button 
                      className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={(e) => e.preventDefault()}
                    >
                      <MoreVertical className="h-4 w-4 text-slate-500" />
                    </button>
                  }
                >
                  <Link
                    to={`/projects/${project.id}`}
                    className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    View Details
                  </Link>
                  <Protected permission="project:delete">
                    <button
                      className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={handleDeleteClick}
                    >
                      <Trash2 className="mr-2 inline h-4 w-4" />
                      Delete Project
                    </button>
                  </Protected>
                </Dropdown>
              </div>
            </div>

            {project.description && (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                {project.description}
              </p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className={cn('text-2xl font-bold', getScoreColor(project.sqs))}>
                  {project.sqs}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">SQS</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                  {project.repositoryCount}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Repos</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                  {project.commits}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Commits</div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className={cn('text-sm font-medium', getScoreColor(project.sqs))}>
                {getScoreLabel(project.sqs)}
              </span>
              <div className="flex items-center gap-1 text-sm">
                {project.trend >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                )}
                <span className={project.trend >= 0 ? 'text-green-500' : 'text-red-500'}>
                  {project.trend >= 0 ? '+' : ''}{project.trend}%
                </span>
              </div>
            </div>
          </CardContent>
        </Link>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Project"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Are you sure you want to delete <strong>{project.name}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}


function CreateProjectModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateProjectFormData) => void
}) {
  const [formData, setFormData] = useState<CreateProjectFormData>({
    name: '',
    description: '',
  })
  const [errors, setErrors] = useState<Partial<CreateProjectFormData>>({})

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Partial<CreateProjectFormData> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Project name is required'
    } else if (formData.name.length < 2) {
      newErrors.name = 'Project name must be at least 2 characters'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSubmit(formData)
    setFormData({ name: '', description: '' })
    setErrors({})
    onClose()
  }

  const handleClose = () => {
    setFormData({ name: '', description: '' })
    setErrors({})
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Project"
      description="Add a new project to your organization"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Project Name *
          </label>
          <Input
            type="text"
            placeholder="Enter project name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            className={cn(
              'flex min-h-[100px] w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200',
              'border-slate-200 placeholder:text-slate-400',
              'focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20',
              'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
              'dark:focus:border-blue-400 dark:focus:ring-blue-400/20'
            )}
            placeholder="Enter project description (optional)"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Plus className="mr-2 h-4 w-4" />
            Create Project
          </Button>
        </div>
      </form>
    </Modal>
  )
}


export function ProjectsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('sqs')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [projects, setProjects] = useState<ExtendedProject[]>([])
  const [loading, setLoading] = useState(true)
  const currentOrganization = useOrganizationStore((s) => s.currentOrganization)
  const [createPending, setCreatePending] = useState(false)

  useEffect(() => {
    const fetchProjects = async () => {
      if (!currentOrganization?.id) {
        setProjects([])
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const data = await projectsService.getAll({ organizationId: currentOrganization.id })
        const items = Array.isArray((data as any)?.items) ? (data as any).items : Array.isArray(data) ? data : []
        setProjects(items.map((p: any) => ({ ...p, trend: p.trend ?? 0, teamCount: p.teamCount ?? 0, commits: p.commits ?? 0 })))
      } catch (err) {
        console.error('Failed to fetch projects:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProjects()
  }, [currentOrganization?.id])

  const filteredAndSortedProjects = useMemo(() => {
    return projects
      .filter((project) =>
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => {
        let aVal: string | number = a[sortField]
        let bVal: string | number = b[sortField]
        
        if (typeof aVal === 'string') {
          aVal = aVal.toLowerCase()
          bVal = (bVal as string).toLowerCase()
          return sortDirection === 'asc' 
            ? aVal.localeCompare(bVal as string)
            : (bVal as string).localeCompare(aVal)
        }
        
        return sortDirection === 'asc' 
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number)
      })
  }, [projects, searchQuery, sortField, sortDirection])

  const handleCreateProject = async (data: CreateProjectFormData) => {
    if (!currentOrganization?.id) {
      alert('Select an organization first to create a project.')
      return
    }
    try {
      setCreatePending(true)
      await projectsService.create({
        name: data.name,
        description: data.description,
      })
      // Refresh list
      const refreshed = await projectsService.getAll({ organizationId: currentOrganization.id })
      const items = Array.isArray((refreshed as any)?.items) ? (refreshed as any).items : Array.isArray(refreshed) ? refreshed : []
      setProjects(items.map((p: any) => ({ ...p, trend: p.trend ?? 0, teamCount: p.teamCount ?? 0, commits: p.commits ?? 0 })))
    } catch (err) {
      console.error('Failed to create project:', err)
      alert('Failed to create project. Please try again.')
    } finally {
      setCreatePending(false)
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    if (!currentOrganization?.id) return
    try {
      await projectsService.delete(projectId)
      setProjects(projects.filter((p) => p.id !== projectId))
    } catch (err) {
      console.error('Failed to delete project:', err)
      alert('Failed to delete project. Please try again.')
    }
  }

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Projects</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Manage and monitor your organization's projects
          </p>
        </div>
        <ProtectedButton permission="project:create" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Project
        </ProtectedButton>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <Input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="max-w-sm"
          />
        </div>
        <Dropdown
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Sort by: {sortField === 'sqs' ? 'SQS' : sortField === 'repositoryCount' ? 'Repos' : sortField === 'commits' ? 'Commits' : 'Name'}
            </Button>
          }
        >
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('sqs')}
          >
            SQS Score
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('repositoryCount')}
          >
            Repository Count
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('commits')}
          >
            Commits
          </button>
          <button
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => handleSortChange('name')}
          >
            Name
          </button>
        </Dropdown>
      </motion.div>

      {/* Project Grid */}
      <motion.div variants={itemVariants}>
        {filteredAndSortedProjects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FolderKanban className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                No projects found
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? 'Try adjusting your search query'
                  : 'Create your first project to get started'}
              </p>
              {!searchQuery && (
                <ProtectedButton permission="project:create" className="mt-4" onClick={() => setIsCreateModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Project
                </ProtectedButton>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedProjects.map((project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <ProjectCard project={project} onDelete={handleDeleteProject} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </motion.div>
  )
}
