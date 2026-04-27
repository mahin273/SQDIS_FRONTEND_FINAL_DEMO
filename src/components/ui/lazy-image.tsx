import * as React from 'react'
import { cn } from '@/lib/utils'
import { useLazyLoad } from '@/hooks/useLazyLoad'

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /**
   * Image source URL
   */
  src: string
  /**
   * Alt text for the image
   */
  alt: string
  /**
   * Placeholder to show while loading
   */
  placeholder?: React.ReactNode
  /**
   * Root margin for intersection observer
   * @default '50px'
   */
  rootMargin?: string
  /**
   * Threshold for intersection observer
   * @default 0.01
   */
  threshold?: number
  /**
   * Whether to use native lazy loading as fallback
   * @default true
   */
  useNativeLazy?: boolean
}

/**
 * LazyImage component with Intersection Observer support
 * 
 * Features:
 * - Uses Intersection Observer for custom lazy loading
 * - Falls back to native loading="lazy" attribute
 * - Shows placeholder while image is not in viewport
 * - Handles loading and error states
 * 
 * @example
 * ```tsx
 * <LazyImage
 *   src="/path/to/image.jpg"
 *   alt="Description"
 *   className="w-full h-auto"
 *   placeholder={<div className="bg-gray-200 animate-pulse" />}
 * />
 * ```
 */
export const LazyImage = React.forwardRef<HTMLImageElement, LazyImageProps>(
  (
    {
      src,
      alt,
      className,
      placeholder,
      rootMargin = '50px',
      threshold = 0.01,
      useNativeLazy = true,
      ...props
    },
    forwardedRef
  ) => {
    const { ref: observerRef, isIntersecting } = useLazyLoad<HTMLDivElement>({
      rootMargin,
      threshold,
      unobserveOnLoad: true,
    })

    const [isLoaded, setIsLoaded] = React.useState(false)
    const [hasError, setHasError] = React.useState(false)
    const imgRef = React.useRef<HTMLImageElement>(null)

    // Combine refs
    React.useImperativeHandle(forwardedRef, () => imgRef.current!)

    const shouldLoad = isIntersecting

    return (
      <div ref={observerRef} className={cn('relative', className)}>
        {shouldLoad ? (
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            loading={useNativeLazy ? 'lazy' : undefined}
            className={cn(
              'transition-opacity duration-300',
              isLoaded ? 'opacity-100' : 'opacity-0',
              className
            )}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            {...props}
          />
        ) : (
          placeholder || (
            <div
              className={cn(
                'bg-gray-200 dark:bg-gray-700 animate-pulse',
                className
              )}
              style={{ aspectRatio: '16/9' }}
            />
          )
        )}
        {hasError && (
          <div
            className={cn(
              'flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-400',
              className
            )}
          >
            <span className="text-sm">Failed to load image</span>
          </div>
        )}
      </div>
    )
  }
)

LazyImage.displayName = 'LazyImage'
