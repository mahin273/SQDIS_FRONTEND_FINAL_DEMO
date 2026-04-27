import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { Tooltip } from '@/components/ui'

interface HeatmapCell {
  x: string
  y: string
  value: number
  label?: string
}

interface HeatmapChartProps {
  data: HeatmapCell[]
  xLabels: string[]
  yLabels: string[]
  height?: number
  colorScale?: 'green' | 'blue' | 'red' | 'purple'
  valueFormatter?: (value: number) => string
  ariaLabel?: string
  ariaDescribedBy?: string
  showDataTable?: boolean
}

const colorScales = {
  green: [
    'bg-green-50 dark:bg-green-950',
    'bg-green-100 dark:bg-green-900',
    'bg-green-200 dark:bg-green-800',
    'bg-green-300 dark:bg-green-700',
    'bg-green-400 dark:bg-green-600',
    'bg-green-500 dark:bg-green-500',
  ],
  blue: [
    'bg-blue-50 dark:bg-blue-950',
    'bg-blue-100 dark:bg-blue-900',
    'bg-blue-200 dark:bg-blue-800',
    'bg-blue-300 dark:bg-blue-700',
    'bg-blue-400 dark:bg-blue-600',
    'bg-blue-500 dark:bg-blue-500',
  ],
  red: [
    'bg-red-50 dark:bg-red-950',
    'bg-red-100 dark:bg-red-900',
    'bg-red-200 dark:bg-red-800',
    'bg-red-300 dark:bg-red-700',
    'bg-red-400 dark:bg-red-600',
    'bg-red-500 dark:bg-red-500',
  ],
  purple: [
    'bg-purple-50 dark:bg-purple-950',
    'bg-purple-100 dark:bg-purple-900',
    'bg-purple-200 dark:bg-purple-800',
    'bg-purple-300 dark:bg-purple-700',
    'bg-purple-400 dark:bg-purple-600',
    'bg-purple-500 dark:bg-purple-500',
  ],
}

export function HeatmapChart({
  data,
  xLabels,
  yLabels,
  height = 200,
  colorScale = 'green',
  valueFormatter = (v) => v.toString(),
  ariaLabel,
  ariaDescribedBy,
  showDataTable = false,
}: HeatmapChartProps) {
  const { maxValue, dataMap } = useMemo(() => {
    const max = Math.max(...data.map((d) => d.value), 1)
    const map = new Map<string, HeatmapCell>()
    data.forEach((d) => map.set(`${d.x}-${d.y}`, d))
    return { maxValue: max, dataMap: map }
  }, [data])

  const getColorClass = (value: number) => {
    const scale = colorScales[colorScale]
    const index = Math.min(Math.floor((value / maxValue) * (scale.length - 1)), scale.length - 1)
    return scale[index]
  }

  const cellSize = Math.min(40, (height - 40) / yLabels.length)

  // Generate default aria-label
  const defaultAriaLabel = `Heatmap chart with ${xLabels.length} columns and ${yLabels.length} rows showing ${data.length} data points`
  const chartAriaLabel = ariaLabel || defaultAriaLabel

  // Generate data summary
  const totalValue = data.reduce((sum, d) => sum + d.value, 0)
  const avgValue = totalValue / data.length
  const dataSummary = `Heatmap contains ${data.length} cells with values ranging from 0 to ${valueFormatter(maxValue)}, average value is ${valueFormatter(avgValue)}.`
  const descriptionId = `heatmap-desc-${Math.random().toString(36).substr(2, 9)}`

  return (
    <div>
      <div 
        className="overflow-x-auto"
        role="img"
        aria-label={chartAriaLabel}
        aria-describedby={ariaDescribedBy || descriptionId}
      >
        <div className="inline-block">
          {/* X-axis labels */}
          <div className="flex" style={{ marginLeft: 80 }}>
            {xLabels.map((label) => (
              <div
                key={label}
                className="text-center text-xs text-slate-500 dark:text-slate-400"
                style={{ width: cellSize, minWidth: cellSize }}
                aria-hidden="true"
              >
                {label}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex flex-col gap-1">
            {yLabels.map((yLabel, yIndex) => (
              <div key={yLabel} className="flex items-center gap-1">
                {/* Y-axis label */}
                <div
                  className="w-20 truncate text-right text-xs text-slate-500 dark:text-slate-400"
                  title={yLabel}
                  aria-hidden="true"
                >
                  {yLabel}
                </div>

                {/* Cells */}
                {xLabels.map((xLabel, xIndex) => {
                  const cell = dataMap.get(`${xLabel}-${yLabel}`)
                  const value = cell?.value ?? 0

                  return (
                    <Tooltip
                      key={`${xLabel}-${yLabel}`}
                      content={
                        <div className="text-sm">
                          <p className="font-medium">{cell?.label || `${xLabel}, ${yLabel}`}</p>
                          <p className="text-slate-400">Value: {valueFormatter(value)}</p>
                        </div>
                      }
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: (yIndex * xLabels.length + xIndex) * 0.01 }}
                        className={cn(
                          'cursor-pointer rounded-sm transition-transform hover:scale-110',
                          getColorClass(value)
                        )}
                        style={{
                          width: cellSize - 2,
                          height: cellSize - 2,
                          minWidth: cellSize - 2,
                        }}
                        aria-hidden="true"
                      />
                    </Tooltip>
                  )
                })}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-4 flex items-center justify-end gap-2" aria-hidden="true">
            <span className="text-xs text-slate-500 dark:text-slate-400">Less</span>
            {colorScales[colorScale].map((color, i) => (
              <div
                key={i}
                className={cn('h-3 w-3 rounded-sm', color)}
              />
            ))}
            <span className="text-xs text-slate-500 dark:text-slate-400">More</span>
          </div>
        </div>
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
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="px-2 py-1 text-left">Row</th>
                  {xLabels.map((label) => (
                    <th key={label} className="px-2 py-1 text-right">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {yLabels.map((yLabel) => (
                  <tr key={yLabel} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1">{yLabel}</td>
                    {xLabels.map((xLabel) => {
                      const cell = dataMap.get(`${xLabel}-${yLabel}`)
                      const value = cell?.value ?? 0
                      return (
                        <td key={`${xLabel}-${yLabel}`} className="px-2 py-1 text-right">
                          {valueFormatter(value)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  )
}
