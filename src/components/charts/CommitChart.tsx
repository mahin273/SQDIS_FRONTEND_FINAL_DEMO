import { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { cn } from '@/lib/utils'

interface CommitData {
  date: string
  feature: number
  bugfix: number
  refactor: number
  docs: number
  other: number
}

interface CommitChartProps {
  data: CommitData[]
  height?: number
  stacked?: boolean
  ariaLabel?: string
  ariaDescribedBy?: string
  showDataTable?: boolean
}

const COLORS = {
  feature: '#22c55e',
  bugfix: '#f59e0b',
  refactor: '#3b82f6',
  docs: '#a855f7',
  other: '#64748b',
}

const LABELS = {
  feature: 'Feature',
  bugfix: 'Bug Fix',
  refactor: 'Refactor',
  docs: 'Documentation',
  other: 'Other',
}

export function CommitChart({ 
  data, 
  height = 250, 
  stacked = true,
  ariaLabel,
  ariaDescribedBy,
  showDataTable = false,
}: CommitChartProps) {
  // Detect mobile screen size with debounced resize handler (Requirements 8.4, 8.5)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640) // 640px is the sm breakpoint
    }
    
    checkMobile()
    
    // Debounce resize handler to improve performance
    let timeoutId: ReturnType<typeof setTimeout>
    const debouncedCheckMobile = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(checkMobile, 300)
    }
    
    window.addEventListener('resize', debouncedCheckMobile)
    return () => {
      clearTimeout(timeoutId)
      window.removeEventListener('resize', debouncedCheckMobile)
    }
  }, [])

  // Scale chart height for mobile
  const chartHeight = isMobile ? Math.min(height * 0.7, 200) : height
  
  // Adjust font sizes for mobile
  const fontSize = isMobile ? 9 : 12
  const legendFontSize = isMobile ? 10 : 12

  // Calculate totals for aria-label
  const totalCommits = data.reduce((sum, d) => 
    sum + d.feature + d.bugfix + d.refactor + d.docs + d.other, 0
  )
  const defaultAriaLabel = `Commit activity chart showing ${totalCommits} total commits across ${data.length} time periods, categorized by type`
  const chartAriaLabel = ariaLabel || defaultAriaLabel

  // Generate data summary
  const featureTotal = data.reduce((sum, d) => sum + d.feature, 0)
  const bugfixTotal = data.reduce((sum, d) => sum + d.bugfix, 0)
  const refactorTotal = data.reduce((sum, d) => sum + d.refactor, 0)
  const docsTotal = data.reduce((sum, d) => sum + d.docs, 0)
  const otherTotal = data.reduce((sum, d) => sum + d.other, 0)
  
  const dataSummary = `Total commits: ${totalCommits}. Features: ${featureTotal}, Bug fixes: ${bugfixTotal}, Refactors: ${refactorTotal}, Documentation: ${docsTotal}, Other: ${otherTotal}.`
  const descriptionId = `commit-chart-desc-${Math.random().toString(36).substr(2, 9)}`

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const total = payload.reduce((sum: number, entry: any) => sum + entry.value, 0)
      return (
        <div 
          className={cn(
            "rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800",
            // Simplified tooltip for mobile - larger touch target, more padding
            isMobile ? "p-2 min-w-[140px]" : "p-3"
          )}
        >
          <p className={cn(
            "mb-1 font-medium text-slate-900 dark:text-slate-100",
            isMobile ? "text-xs mb-1" : "text-sm mb-2"
          )}>
            {label}
          </p>
          {payload.map((entry: any) => (
            <div 
              key={entry.dataKey} 
              className={cn(
                "flex items-center gap-2",
                isMobile ? "text-xs mb-0.5" : "text-sm justify-between gap-4"
              )}
            >
              <div className="flex items-center gap-1.5">
                <div
                  className={cn(
                    "rounded-sm",
                    isMobile ? "h-2.5 w-2.5" : "h-3 w-3"
                  )}
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-slate-600 dark:text-slate-400">
                  {isMobile 
                    ? entry.dataKey.charAt(0).toUpperCase() + entry.dataKey.slice(1, 3)
                    : LABELS[entry.dataKey as keyof typeof LABELS]
                  }
                </span>
              </div>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {entry.value}
              </span>
            </div>
          ))}
          <div className={cn(
            "border-t border-slate-200 dark:border-slate-700",
            isMobile ? "mt-1 pt-1" : "mt-2 pt-2"
          )}>
            <div className={cn(
              "flex items-center justify-between font-medium",
              isMobile ? "text-xs" : "text-sm"
            )}>
              <span className="text-slate-600 dark:text-slate-400">Total</span>
              <span className="text-slate-900 dark:text-slate-100">{total}</span>
            </div>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div>
      <div
        role="img"
        aria-label={chartAriaLabel}
        aria-describedby={ariaDescribedBy || descriptionId}
      >
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart 
            data={data} 
            margin={isMobile 
              ? { top: 5, right: 0, left: -15, bottom: 5 } 
              : { top: 5, right: 5, left: 5, bottom: 5 }
            }
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-700"
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize }}
              tickLine={false}
              axisLine={false}
              className="text-slate-500"
              interval={isMobile ? 'preserveStartEnd' : undefined}
              angle={isMobile ? -45 : 0}
              textAnchor={isMobile ? 'end' : 'middle'}
              height={isMobile ? 50 : 30}
            />
            <YAxis
              tick={{ fontSize }}
              tickLine={false}
              axisLine={false}
              className="text-slate-500"
              width={isMobile ? 30 : 60}
            />
            <Tooltip 
              content={<CustomTooltip />}
              // Touch-friendly tooltip
              cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }}
            />
            <Legend
              wrapperStyle={{ fontSize: legendFontSize }}
              formatter={(value) => {
                const label = LABELS[value as keyof typeof LABELS]
                // Shorten legend labels on mobile
                return isMobile ? label.split(' ')[0] : label
              }}
              iconSize={isMobile ? 8 : 14}
              iconType="square"
            />
            <Bar
              dataKey="feature"
              stackId={stacked ? 'stack' : undefined}
              fill={COLORS.feature}
              radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
            <Bar
              dataKey="bugfix"
              stackId={stacked ? 'stack' : undefined}
              fill={COLORS.bugfix}
              radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
            <Bar
              dataKey="refactor"
              stackId={stacked ? 'stack' : undefined}
              fill={COLORS.refactor}
              radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
            <Bar
              dataKey="docs"
              stackId={stacked ? 'stack' : undefined}
              fill={COLORS.docs}
              radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
            <Bar
              dataKey="other"
              stackId={stacked ? 'stack' : undefined}
              fill={COLORS.other}
              radius={stacked ? [4, 4, 0, 0] : [4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Hidden description for screen readers */}
      <div id={descriptionId} className="sr-only">
        {dataSummary}
      </div>

      {/* Optional data table alternative */}
      {showDataTable && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-300">
            View data table
          </summary>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="px-2 py-1 text-left">Date</th>
                <th className="px-2 py-1 text-right">Feature</th>
                <th className="px-2 py-1 text-right">Bug Fix</th>
                <th className="px-2 py-1 text-right">Refactor</th>
                <th className="px-2 py-1 text-right">Docs</th>
                <th className="px-2 py-1 text-right">Other</th>
                <th className="px-2 py-1 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => {
                const total = row.feature + row.bugfix + row.refactor + row.docs + row.other
                return (
                  <tr key={index} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1">{row.date}</td>
                    <td className="px-2 py-1 text-right">{row.feature}</td>
                    <td className="px-2 py-1 text-right">{row.bugfix}</td>
                    <td className="px-2 py-1 text-right">{row.refactor}</td>
                    <td className="px-2 py-1 text-right">{row.docs}</td>
                    <td className="px-2 py-1 text-right">{row.other}</td>
                    <td className="px-2 py-1 text-right font-medium">{total}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
}
