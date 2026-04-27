import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Search,
  Filter,
  FileCode,
  Clock,
  User,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Flame,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, Input, Button, Dropdown } from '@/components/ui'
import { TrendChart, HeatmapChart } from '@/components/charts'
import { cn } from '@/lib/utils'
import { debtService } from '@/services'
import type {
  DebtItem,
  HotSpot,
  DebtTrend,
  DeveloperAttribution,
  DebtRecommendation,
} from '@/services/debt.service'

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

type DebtMarker = 'TODO' | 'FIXME' | 'HACK' | 'XXX'
type DebtStatus = 'OPEN' | 'RESOLVED'

// Marker weight configuration
const markerWeights: Record<DebtMarker, number> = {
  HACK: 3,
  FIXME: 2,
  XXX: 2,
  TODO: 1,
}


function getMarkerColor(marker: DebtMarker) {
  switch (marker) {
    case 'HACK':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'FIXME':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'XXX':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    case 'TODO':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
  }
}

function getMarkerIcon(marker: DebtMarker) {
  switch (marker) {
    case 'HACK':
      return <AlertTriangle className="h-3 w-3" />
    case 'FIXME':
      return <XCircle className="h-3 w-3" />
    case 'XXX':
      return <AlertTriangle className="h-3 w-3" />
    case 'TODO':
      return <Clock className="h-3 w-3" />
  }
}

function getPriorityColor(priority: 'HIGH' | 'MEDIUM' | 'LOW') {
  switch (priority) {
    case 'HIGH':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'MEDIUM':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'LOW':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDaysAgo(dateString: string): string {
  const days = Math.floor((Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24))
  if (days === 0) return 'Today'
  if (days === 1) return '1 day ago'
  return `${days} days ago`
}


// Debt Item Card Component
function DebtItemCard({ item }: { item: DebtItem }) {
  const isResolved = item.status === 'RESOLVED'

  return (
    <Card className={cn(isResolved && 'opacity-60')}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                getMarkerColor(item.marker)
              )}>
                {getMarkerIcon(item.marker)}
                {item.marker}
              </span>
              {isResolved ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Resolved
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  Open
                </span>
              )}
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Weight: {markerWeights[item.marker]}x
              </span>
            </div>
            <p className="text-sm text-slate-900 dark:text-slate-100 mb-2">
              {item.content}
            </p>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <FileCode className="h-3 w-3" />
                {item.filePath}:{item.lineNumber}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDaysAgo(item.createdAt)}
              </span>
              {item.creatorName && (
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {item.creatorName}
                </span>
              )}
            </div>
            {isResolved && item.resolverName && item.resolvedAt && (
              <div className="mt-2 text-xs text-green-600 dark:text-green-400">
                Resolved by {item.resolverName} on {formatDate(item.resolvedAt)}
              </div>
            )}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {item.repositoryName}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


// Hot Spot Card Component
function HotSpotCard({ hotSpot, rank }: { hotSpot: HotSpot; rank: number }) {
  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
      <div className={cn(
        'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold',
        rank <= 3 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
      )}>
        {rank}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <FileCode className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            {hotSpot.filePath}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          {(hotSpot.markers || []).map(({ marker, count }) => (
            <span
              key={marker}
              className={cn(
                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs',
                getMarkerColor(marker as DebtMarker)
              )}
            >
              {marker}: {count}
            </span>
          ))}
        </div>
      </div>
      <div className="text-right">
        <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {hotSpot.weightedScore}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          weighted score
        </div>
      </div>
    </div>
  )
}

// Recommendation Card Component
function RecommendationCard({ recommendation }: { recommendation: DebtRecommendation }) {
  return (
    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <span className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
              getPriorityColor(recommendation.priority)
            )}>
              {recommendation.priority}
            </span>
          </div>
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-1">
            {recommendation.title}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
            {recommendation.description}
          </p>
          {recommendation.filePath && (
            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <FileCode className="h-3 w-3" />
              {recommendation.filePath}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 dark:text-slate-400">Est. effort</div>
          <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {recommendation.estimatedEffort}
          </div>
        </div>
      </div>
    </div>
  )
}


// Developer Attribution Row Component
function DeveloperAttributionRow({ developer }: { developer: DeveloperAttribution }) {
  const isPositive = developer.netDebt < 0

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-medium">
        {developer.developerName.charAt(0)}
      </div>
      <div className="flex-1">
        <div className="font-medium text-slate-900 dark:text-slate-100">
          {developer.developerName}
        </div>
      </div>
      <div className="flex items-center gap-6 text-sm">
        <div className="text-center">
          <div className="text-red-600 dark:text-red-400 font-medium">
            +{developer.introduced}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Introduced</div>
        </div>
        <div className="text-center">
          <div className="text-green-600 dark:text-green-400 font-medium">
            -{developer.resolved}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Resolved</div>
        </div>
        <div className="text-center min-w-[60px]">
          <div className={cn(
            'flex items-center justify-center gap-1 font-bold',
            isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
          )}>
            {isPositive ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
            {Math.abs(developer.netDebt)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Net</div>
        </div>
      </div>
    </div>
  )
}


// Main DebtPage component
export function DebtPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [markerFilter, setMarkerFilter] = useState<DebtMarker | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<DebtStatus | 'ALL'>('ALL')
  const [activeTab, setActiveTab] = useState<'items' | 'hotspots' | 'trends' | 'recommendations' | 'attribution'>('items')
  const [loading, setLoading] = useState(true)
  
  // Data state
  const [debtItems, setDebtItems] = useState<DebtItem[]>([])
  const [hotSpots, setHotSpots] = useState<HotSpot[]>([])
  const [trendData, setTrendData] = useState<DebtTrend[]>([])
  const [recommendations, setRecommendations] = useState<DebtRecommendation[]>([])
  const [attribution, setAttribution] = useState<DeveloperAttribution[]>([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [itemsData, hotspotsData, trendsData, recsData, attrData] = await Promise.all([
        debtService.getAll().catch(() => ({ data: [] })),
        debtService.getHotSpots().catch(() => []),
        debtService.getTrends().catch(() => []),
        debtService.getRecommendations().catch(() => []),
        debtService.getAttribution().catch(() => []),
      ])
      
      setDebtItems(Array.isArray(itemsData) ? itemsData : itemsData.data || [])
      setHotSpots(Array.isArray(hotspotsData) ? hotspotsData : [])
      setTrendData(Array.isArray(trendsData) ? trendsData : [])
      setRecommendations(Array.isArray(recsData) ? recsData : [])
      setAttribution(Array.isArray(attrData) ? attrData : [])
    } catch (err) {
      console.error('Failed to fetch debt data:', err)
    } finally {
      setLoading(false)
    }
  }

  // Filter debt items
  const filteredDebtItems = useMemo(() => {
    return debtItems.filter((item) => {
      const matchesSearch =
        (item.content?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (item.filePath?.toLowerCase() || '').includes(searchQuery.toLowerCase())
      const matchesMarker = markerFilter === 'ALL' || item.marker === markerFilter
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter
      return matchesSearch && matchesMarker && matchesStatus
    })
  }, [debtItems, searchQuery, markerFilter, statusFilter])

  // Calculate summary stats
  const stats = useMemo(() => {
    const openItems = debtItems.filter(i => i.status === 'OPEN')
    const totalWeightedScore = openItems.reduce((sum, item) => sum + markerWeights[item.marker], 0)
    const byMarker = {
      TODO: openItems.filter(i => i.marker === 'TODO').length,
      FIXME: openItems.filter(i => i.marker === 'FIXME').length,
      HACK: openItems.filter(i => i.marker === 'HACK').length,
      XXX: openItems.filter(i => i.marker === 'XXX').length,
    }
    const resolvedThisWeek = debtItems.filter(i => 
      i.status === 'RESOLVED' && 
      i.resolvedAt && 
      new Date(i.resolvedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length
    return { openCount: openItems.length, totalWeightedScore, byMarker, resolvedThisWeek }
  }, [debtItems])

  // Prepare heatmap data
  const heatmapData = useMemo(() => {
    return hotSpots.flatMap(hotSpot => {
      const module = hotSpot.filePath.split('/').slice(0, 2).join('/')
      return (hotSpot.markers || []).map(m => ({
        x: m.marker,
        y: module,
        value: m.count,
        label: `${hotSpot.filePath}: ${m.count} ${m.marker}`,
      }))
    })
  }, [hotSpots])

  const heatmapModules = [...new Set(hotSpots.map(h => h.filePath.split('/').slice(0, 2).join('/')))]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Technical Debt</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Track and manage technical debt markers in your codebase
          </p>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.openCount}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Open Items</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                <Flame className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.totalWeightedScore}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Weighted Score</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.byMarker.TODO}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">TODOs</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <XCircle className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.byMarker.FIXME + stats.byMarker.HACK + stats.byMarker.XXX}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Critical Items</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {stats.resolvedThisWeek}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400">Resolved (7d)</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>


      {/* Tabs */}
      <motion.div variants={itemVariants} className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'items', label: 'Debt Items' },
            { id: 'hotspots', label: 'Hot Spots' },
            { id: 'trends', label: 'Trends' },
            { id: 'recommendations', label: 'Recommendations' },
            { id: 'attribution', label: 'Attribution' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Tab Content */}
      {activeTab === 'items' && (
        <motion.div variants={itemVariants} className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search debt items..."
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
                  Marker: {markerFilter === 'ALL' ? 'All' : markerFilter}
                </Button>
              }
            >
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setMarkerFilter('ALL')}
              >
                All Markers
              </button>
              {(['TODO', 'FIXME', 'HACK', 'XXX'] as DebtMarker[]).map((marker) => (
                <button
                  key={marker}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                  onClick={() => setMarkerFilter(marker)}
                >
                  {marker}
                </button>
              ))}
            </Dropdown>
            <Dropdown
              trigger={
                <Button variant="outline" size="sm">
                  <Filter className="mr-2 h-4 w-4" />
                  Status: {statusFilter === 'ALL' ? 'All' : statusFilter}
                </Button>
              }
            >
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStatusFilter('ALL')}
              >
                All Statuses
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStatusFilter('OPEN')}
              >
                Open
              </button>
              <button
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => setStatusFilter('RESOLVED')}
              >
                Resolved
              </button>
            </Dropdown>
          </div>

          {/* Debt Items List */}
          <div className="space-y-3">
            {filteredDebtItems.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <AlertTriangle className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-slate-100">
                    No debt items found
                  </h3>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    {debtItems.length === 0 ? 'No technical debt tracked yet' : 'Try adjusting your filters'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredDebtItems.map((item) => (
                <DebtItemCard key={item.id} item={item} />
              ))
            )}
          </div>
        </motion.div>
      )}


      {activeTab === 'hotspots' && (
        <motion.div variants={itemVariants} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Hot Spots List */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Top Hot Spots
                </h3>
                {hotSpots.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500">No hot spots detected</p>
                ) : (
                  <div className="space-y-3">
                    {hotSpots.map((hotSpot, index) => (
                      <HotSpotCard key={hotSpot.filePath} hotSpot={hotSpot} rank={index + 1} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Heatmap */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Debt Distribution Heatmap
                </h3>
                {heatmapData.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500">No data available</p>
                ) : (
                  <HeatmapChart
                    data={heatmapData}
                    xLabels={['TODO', 'FIXME', 'HACK', 'XXX']}
                    yLabels={heatmapModules}
                    colorScale="red"
                    valueFormatter={(v) => `${v} items`}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      )}

      {activeTab === 'trends' && (
        <motion.div variants={itemVariants} className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Debt Trend Over Time
              </h3>
              {trendData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <TrendingUp className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No trend data available yet
                  </p>
                </div>
              ) : (
                <TrendChart
                  data={trendData}
                  height={300}
                  color="amber"
                  valueFormatter={(v) => `${v} items`}
                />
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {activeTab === 'recommendations' && (
        <motion.div variants={itemVariants} className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Prioritized Recommendations
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                AI-generated recommendations based on debt analysis and impact assessment
              </p>
              {recommendations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Lightbulb className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No recommendations available
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recommendations.map((rec) => (
                    <RecommendationCard key={rec.id} recommendation={rec} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {activeTab === 'attribution' && (
        <motion.div variants={itemVariants} className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Developer Attribution
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                Track who introduces and resolves technical debt
              </p>
              {attribution.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <User className="h-12 w-12 text-slate-300 dark:text-slate-600" />
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    No attribution data available
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {attribution
                    .sort((a, b) => a.netDebt - b.netDebt)
                    .map((developer) => (
                      <DeveloperAttributionRow key={developer.developerId} developer={developer} />
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  )
}
