import { useEffect, useCallback, RefObject } from 'react'

/**
 * Hook for managing keyboard navigation within a container
 * Supports arrow key navigation, Enter/Space activation, and Escape handling
 */
export function useKeyboardNavigation<T extends HTMLElement>({
  containerRef,
  itemSelector,
  onActivate,
  onEscape,
  enabled = true,
  orientation = 'vertical',
}: {
  containerRef: RefObject<T>
  itemSelector: string
  onActivate?: (element: Element, index: number) => void
  onEscape?: () => void
  enabled?: boolean
  orientation?: 'vertical' | 'horizontal' | 'both'
}) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled || !containerRef.current) return

      const items = Array.from(
        containerRef.current.querySelectorAll(itemSelector)
      ).filter((el) => {
        const htmlEl = el as HTMLElement
        return (
          !htmlEl.hasAttribute('disabled') &&
          htmlEl.offsetParent !== null && // visible
          htmlEl.tabIndex !== -1
        )
      })

      if (items.length === 0) return

      const activeElement = document.activeElement
      const currentIndex = items.indexOf(activeElement as Element)

      let nextIndex = currentIndex

      switch (event.key) {
        case 'ArrowDown':
          if (orientation === 'vertical' || orientation === 'both') {
            event.preventDefault()
            nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0
          }
          break
        case 'ArrowUp':
          if (orientation === 'vertical' || orientation === 'both') {
            event.preventDefault()
            nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1
          }
          break
        case 'ArrowRight':
          if (orientation === 'horizontal' || orientation === 'both') {
            event.preventDefault()
            nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0
          }
          break
        case 'ArrowLeft':
          if (orientation === 'horizontal' || orientation === 'both') {
            event.preventDefault()
            nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1
          }
          break
        case 'Home':
          event.preventDefault()
          nextIndex = 0
          break
        case 'End':
          event.preventDefault()
          nextIndex = items.length - 1
          break
        case 'Enter':
        case ' ':
          if (currentIndex >= 0 && onActivate) {
            event.preventDefault()
            onActivate(items[currentIndex], currentIndex)
          }
          break
        case 'Escape':
          if (onEscape) {
            event.preventDefault()
            onEscape()
          }
          break
        default:
          return
      }

      if (nextIndex !== currentIndex && nextIndex >= 0) {
        const nextElement = items[nextIndex] as HTMLElement
        nextElement.focus()
      }
    },
    [containerRef, itemSelector, onActivate, onEscape, enabled, orientation]
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container || !enabled) return

    container.addEventListener('keydown', handleKeyDown)
    return () => container.removeEventListener('keydown', handleKeyDown)
  }, [containerRef, handleKeyDown, enabled])
}

/**
 * Hook for global keyboard shortcuts
 */
export function useKeyboardShortcuts(
  shortcuts: Record<string, (event: KeyboardEvent) => void>,
  enabled = true
) {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      // Build shortcut key string (e.g., "ctrl+s", "alt+n")
      const parts: string[] = []
      if (event.ctrlKey || event.metaKey) parts.push('ctrl')
      if (event.altKey) parts.push('alt')
      if (event.shiftKey) parts.push('shift')
      parts.push(event.key.toLowerCase())
      
      const shortcutKey = parts.join('+')
      
      const handler = shortcuts[shortcutKey]
      if (handler) {
        event.preventDefault()
        handler(event)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts, enabled])
}

/**
 * Hook for managing focus trap within a modal or dialog
 */
export function useFocusTrap<T extends HTMLElement>(
  containerRef: RefObject<T>,
  enabled = true
) {
  useEffect(() => {
    if (!enabled || !containerRef.current) return

    const container = containerRef.current
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    // Focus first element on mount
    firstElement?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return

      if (event.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          event.preventDefault()
          lastElement?.focus()
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          event.preventDefault()
          firstElement?.focus()
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown)
    return () => container.removeEventListener('keydown', handleKeyDown)
  }, [containerRef, enabled])
}

/**
 * Hook for restoring focus when a component unmounts
 */
export function useRestoreFocus(enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const previousActiveElement = document.activeElement as HTMLElement

    return () => {
      // Restore focus when component unmounts
      if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
        previousActiveElement.focus()
      }
    }
  }, [enabled])
}
