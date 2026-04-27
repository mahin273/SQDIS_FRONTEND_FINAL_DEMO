import { useEffect, useRef, useState } from 'react'

interface UseLazyLoadOptions {
  /**
   * Root margin for the intersection observer
   * @default '50px'
   */
  rootMargin?: string
  /**
   * Threshold for the intersection observer
   * @default 0.01
   */
  threshold?: number
  /**
   * Whether to unobserve after loading
   * @default true
   */
  unobserveOnLoad?: boolean
}

/**
 * Custom hook for lazy loading using Intersection Observer API
 * 
 * @param options - Configuration options for the intersection observer
 * @returns Object containing ref to attach to element and loading state
 * 
 * @example
 * ```tsx
 * const { ref, isIntersecting } = useLazyLoad()
 * 
 * return (
 *   <div ref={ref}>
 *     {isIntersecting && <img src="image.jpg" alt="Lazy loaded" />}
 *   </div>
 * )
 * ```
 */
export function useLazyLoad<T extends HTMLElement = HTMLDivElement>(
  options: UseLazyLoadOptions = {}
) {
  const {
    rootMargin = '50px',
    threshold = 0.01,
    unobserveOnLoad = true,
  } = options

  const ref = useRef<T>(null)
  const [isIntersecting, setIsIntersecting] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    // Check if IntersectionObserver is supported
    if (!('IntersectionObserver' in window)) {
      // Fallback: load immediately if not supported
      setIsIntersecting(true)
      return
    }

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsIntersecting(true)
            
            // Unobserve after loading if configured
            if (unobserveOnLoad && observerRef.current) {
              observerRef.current.unobserve(entry.target)
            }
          }
        })
      },
      {
        rootMargin,
        threshold,
      }
    )

    // Start observing
    observerRef.current.observe(element)

    // Cleanup
    return () => {
      if (observerRef.current && element) {
        observerRef.current.unobserve(element)
      }
    }
  }, [rootMargin, threshold, unobserveOnLoad])

  return { ref, isIntersecting }
}
