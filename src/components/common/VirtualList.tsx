import * as React from 'react'
import { VariableSizeList } from 'react-window'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'

export interface VirtualListProps {
  /**
   * Array of items to render
   */
  items: any[]
  /**
   * Render function for each item
   */
  renderItem: (item: any, index: number) => React.ReactNode
  /**
   * Height of each item (fixed) or function to calculate height per item (variable)
   */
  itemHeight?: number | ((index: number) => number)
  /**
   * Height of the list container
   */
  height: number
  /**
   * Width of the list container
   */
  width: string | number
  /**
   * Loading state for lazy-loaded items
   */
  loading?: boolean
  /**
   * Additional CSS classes for the container
   */
  className?: string
  /**
   * Callback when scrolling near the end (for infinite scroll)
   */
  onEndReached?: () => void
  /**
   * Threshold for triggering onEndReached (in pixels from bottom)
   */
  endReachedThreshold?: number
}

/**
 * VirtualList component for rendering large lists efficiently
 * 
 * Features:
 * - Virtual scrolling using react-window for performance
 * - Support for fixed or variable item heights
 * - Loading indicators for lazy-loaded items
 * - Infinite scroll support via onEndReached callback
 * - Optimized for lists exceeding 100 items
 */
export function VirtualList({
  items,
  renderItem,
  itemHeight = 50,
  height,
  width,
  loading = false,
  className,
  onEndReached,
  endReachedThreshold = 200,
}: VirtualListProps) {
  const listRef = React.useRef<VariableSizeList>(null)
  const itemSizeCache = React.useRef<Map<number, number>>(new Map())

  // Get item size - supports both fixed and variable heights
  const getItemSize = React.useCallback(
    (index: number) => {
      if (typeof itemHeight === 'function') {
        // Check cache first
        if (itemSizeCache.current.has(index)) {
          return itemSizeCache.current.get(index)!
        }
        // Calculate and cache
        const size = itemHeight(index)
        itemSizeCache.current.set(index, size)
        return size
      }
      return itemHeight
    },
    [itemHeight]
  )

  // Clear cache when items change
  React.useEffect(() => {
    itemSizeCache.current.clear()
    listRef.current?.resetAfterIndex(0)
  }, [items])

  // Handle scroll for infinite loading
  const handleScroll = React.useCallback(
    ({ scrollOffset, scrollUpdateWasRequested }: { scrollOffset: number; scrollUpdateWasRequested: boolean }) => {
      if (!onEndReached || scrollUpdateWasRequested || loading) {
        return
      }

      // Calculate total height
      let totalHeight = 0
      for (let i = 0; i < items.length; i++) {
        totalHeight += getItemSize(i)
      }

      // Check if near the end
      const distanceFromEnd = totalHeight - (scrollOffset + height)
      if (distanceFromEnd < endReachedThreshold) {
        onEndReached()
      }
    },
    [onEndReached, loading, items.length, height, endReachedThreshold, getItemSize]
  )

  // Row renderer
  const Row = React.useCallback(
    ({ index, style }: { index: number; style: React.CSSProperties }) => {
      const item = items[index]
      return (
        <div style={style} className="px-2">
          {renderItem(item, index)}
        </div>
      )
    },
    [items, renderItem]
  )

  // Handle empty state
  if (items.length === 0 && !loading) {
    return (
      <div
        className={cn(
          'flex items-center justify-center text-zinc-400 text-sm',
          className
        )}
        style={{ height, width }}
      >
        No items to display
      </div>
    )
  }

  return (
    <div className={cn('relative', className)}>
      <VariableSizeList
        ref={listRef}
        height={height}
        itemCount={items.length}
        itemSize={getItemSize}
        width={width}
        onScroll={handleScroll}
        className="scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-zinc-900"
      >
        {Row}
      </VariableSizeList>
      
      {/* Loading indicator */}
      {loading && (
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center py-4 bg-gradient-to-t from-black/80 to-transparent">
          <Spinner size="sm" />
          <span className="ml-2 text-sm text-zinc-400">Loading more...</span>
        </div>
      )}
    </div>
  )
}
