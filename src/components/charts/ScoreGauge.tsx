import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { cn, getScoreColor, getScoreLabel } from '@/lib/utils'

interface ScoreGaugeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  animated?: boolean
  ariaLabel?: string
}

const sizeConfig = {
  sm: { 
    svgSize: 80, 
    radius: 28, 
    strokeWidth: 6, 
    fontSize: 'text-xl',
    mobileSvgSize: 70,
    mobileRadius: 24,
    mobileStrokeWidth: 5,
    mobileFontSize: 'text-lg'
  },
  md: { 
    svgSize: 128, 
    radius: 45, 
    strokeWidth: 10, 
    fontSize: 'text-3xl',
    mobileSvgSize: 100,
    mobileRadius: 35,
    mobileStrokeWidth: 8,
    mobileFontSize: 'text-2xl'
  },
  lg: { 
    svgSize: 180, 
    radius: 65, 
    strokeWidth: 14, 
    fontSize: 'text-4xl',
    mobileSvgSize: 140,
    mobileRadius: 50,
    mobileStrokeWidth: 11,
    mobileFontSize: 'text-3xl'
  },
}

export function ScoreGauge({ 
  score, 
  size = 'md', 
  showLabel = true, 
  animated = true,
  ariaLabel,
}: ScoreGaugeProps) {
  const config = sizeConfig[size]
  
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

  // Use mobile-specific sizes when on mobile
  const svgSize = isMobile ? config.mobileSvgSize : config.svgSize
  const radius = isMobile ? config.mobileRadius : config.radius
  const strokeWidth = isMobile ? config.mobileStrokeWidth : config.strokeWidth
  const fontSize = isMobile ? config.mobileFontSize : config.fontSize
  
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference
  const center = svgSize / 2

  const scoreLabel = getScoreLabel(score)
  const defaultAriaLabel = `Score gauge showing ${score} out of 100, rated as ${scoreLabel}`
  const gaugeAriaLabel = ariaLabel || defaultAriaLabel

  // Determine pattern based on score for WCAG 2.1 AA compliance
  const getPatternId = (score: number) => {
    if (score >= 80) return 'gauge-pattern-excellent'
    if (score >= 60) return 'gauge-pattern-good'
    if (score >= 40) return 'gauge-pattern-fair'
    return 'gauge-pattern-poor'
  }

  const patternId = getPatternId(score)

  return (
    <div 
      className="relative flex items-center justify-center"
      role="img"
      aria-label={gaugeAriaLabel}
    >
      <svg
        className="-rotate-90 transform"
        width={svgSize}
        height={svgSize}
        aria-hidden="true"
      >
        {/* SVG Pattern definitions for non-color indicators */}
        <defs>
          <pattern id="gauge-pattern-excellent" patternUnits="userSpaceOnUse" width="4" height="4">
            <circle cx="2" cy="2" r="0.8" fill="rgba(255,255,255,0.3)" />
          </pattern>
          <pattern id="gauge-pattern-good" patternUnits="userSpaceOnUse" width="6" height="6">
            <path d="M 0 6 L 6 0" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          </pattern>
          <pattern id="gauge-pattern-fair" patternUnits="userSpaceOnUse" width="6" height="6">
            <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          </pattern>
          <pattern id="gauge-pattern-poor" patternUnits="userSpaceOnUse" width="4" height="4">
            <rect x="0" y="0" width="2" height="2" fill="rgba(255,255,255,0.3)" />
            <rect x="2" y="2" width="2" height="2" fill="rgba(255,255,255,0.3)" />
          </pattern>
        </defs>
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-slate-200 dark:text-slate-700"
        />
        {/* Progress circle with pattern */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill={`url(#${patternId})`}
          strokeLinecap="round"
          className={getScoreColor(score)}
          initial={animated ? { strokeDashoffset: circumference } : { strokeDashoffset }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            strokeDasharray: circumference,
          }}
        />
      </svg>
      <div className="absolute flex flex-col items-center" aria-hidden="true">
        <motion.span
          className={cn(fontSize, 'font-bold', getScoreColor(score))}
          initial={animated ? { opacity: 0, scale: 0.5 } : { opacity: 1, scale: 1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: animated ? 0.5 : 0 }}
        >
          {score}
        </motion.span>
        {showLabel && (
          <span className={cn(
            "text-slate-500 dark:text-slate-400",
            isMobile ? "text-[10px]" : "text-xs"
          )}>
            {scoreLabel}
          </span>
        )}
      </div>
    </div>
  )
}
