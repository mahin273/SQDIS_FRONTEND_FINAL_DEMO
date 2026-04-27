import React, { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts'
import { cn } from '@/lib/utils'

interface DataPoint {
  date: string
  value: number
  label?: string
}

interface TrendChartProps {
  data: DataPoint[]
  height?: number
  showGrid?: boolean
  showArea?: boolean
  color?: 'blue' | 'green' | 'purple' | 'amber'
  valueFormatter?: (value: number) => string
  ariaLabel?: string
  ariaDescribedBy?: string
  showDataTable?: boolean
}

const colorConfig = {
  blue: { stroke: '#3b82f6', fill: 'rgba(59, 130, 246, 0.1)' },
  green: { stroke: '#22c55e', fill: 'rgba(34, 197, 94, 0.1)' },
  purple: { stroke: '#a855f7', fill: 'rgba(168, 85, 247, 0.1)' },
  amber: { stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.1)' },
}

export const TrendChart = React.memo(function TrendChart({
  data,
  height = 200,
  showGrid = true,
  showArea = true,
  color = 'blue',
  valueFormatter = (v) => v.toString(),
  ariaLabel,
  ariaDescribedBy,
  showDataTable = false,
}: TrendChartProps) {
  const colors = colorConfig[color]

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
  const chartHeight = isMobile ? Math.min(height * 0.7, 180) : height
  
  // Adjust font sizes for mobile
  const fontSize = isMobile ? 10 : 12
  const tickCount = isMobile ? 4 : undefined

  // Generate default aria-label if not provided
  const defaultAriaLabel = `Trend chart showing ${data.length} data points from ${data[0]?.date || 'start'} to ${data[data.length - 1]?.date || 'end'}`
  const chartAriaLabel = ariaLabel || defaultAriaLabel

  // Generate data summary for aria-describedby
  const minValue = Math.min(...data.map(d => d.value))
  const maxValue = Math.max(...data.map(d => d.value))
  const avgValue = data.reduce((sum, d) => sum + d.value, 0) / data.length
  const dataSummary = `Data ranges from ${valueFormatter(minValue)} to ${valueFormatter(maxValue)}, with an average of ${valueFormatter(avgValue)}.`
  const descriptionId = `trend-chart-desc-${Math.random().toString(36).substr(2, 9)}`

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div 
          className={cn(
            "rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800",
            // Simplified tooltip for mobile - larger touch target, more padding
            isMobile ? "p-2 min-w-[120px]" : "p-3"
          )}
        >
          <p className={cn(
            "font-medium text-slate-900 dark:text-slate-100",
            isMobile ? "text-xs" : "text-sm"
          )}>
            {label}
          </p>
          <p className={cn(
            "text-slate-600 dark:text-slate-400",
            isMobile ? "text-xs" : "text-sm"
          )}>
            <span className="font-semibold">{valueFormatter(payload[0].value)}</span>
          </p>
        </div>
      )
    }
    return null
  }

  const ChartComponent = showArea ? AreaChart : LineChart

  return (
    <div>
      <div
        role="img"
        aria-label={chartAriaLabel}
        aria-describedby={ariaDescribedBy || descriptionId}
      >
        <ResponsiveContainer width="100%" height={chartHeight}>
          <ChartComponent 
            data={data} 
            margin={isMobile 
              ? { top: 5, right: 0, left: -10, bottom: 5 } 
              : { top: 5, right: 5, left: 5, bottom: 5 }
            }
          >
            {showGrid && (
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-700"
              />
            )}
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
              tickFormatter={valueFormatter}
              width={isMobile ? 35 : 60}
              tickCount={tickCount}
            />
            <Tooltip 
              content={<CustomTooltip />}
              // Touch-friendly tooltip positioning
              cursor={isMobile ? { strokeWidth: 2 } : true}
            />
            {showArea ? (
              <Area
                type="monotone"
                dataKey="value"
                stroke={colors.stroke}
                fill={colors.fill}
                strokeWidth={isMobile ? 1.5 : 2}
              />
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                stroke={colors.stroke}
                strokeWidth={isMobile ? 1.5 : 2}
                dot={false}
                activeDot={{ r: isMobile ? 3 : 4, fill: colors.stroke }}
              />
            )}
          </ChartComponent>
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
                <th className="px-2 py-1 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.map((point, index) => (
                <tr key={index} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-2 py-1">{point.date}</td>
                  <td className="px-2 py-1 text-right">{valueFormatter(point.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
})
