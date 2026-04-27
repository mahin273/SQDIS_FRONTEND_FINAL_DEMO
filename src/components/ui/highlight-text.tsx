import { cn } from '@/lib/utils'

interface HighlightTextProps {
  text: string
  query: string
  className?: string
  highlightClassName?: string
}

/**
 * Component that highlights matching text within a string
 * Used for search result highlighting
 */
export function HighlightText({
  text,
  query,
  className,
  highlightClassName = 'bg-yellow-200 dark:bg-yellow-900/50 font-medium',
}: HighlightTextProps) {
  if (!query.trim()) {
    return <span className={className}>{text}</span>
  }

  // Escape special regex characters in the query
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  
  // Create case-insensitive regex to find all matches
  const regex = new RegExp(`(${escapedQuery})`, 'gi')
  const parts = text.split(regex)

  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Check if this part matches the query (case-insensitive)
        const isMatch = regex.test(part)
        // Reset regex lastIndex for next iteration
        regex.lastIndex = 0
        
        return isMatch ? (
          <mark key={index} className={cn('rounded px-0.5', highlightClassName)}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      })}
    </span>
  )
}
