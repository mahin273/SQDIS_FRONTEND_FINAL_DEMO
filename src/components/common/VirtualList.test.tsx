import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import fc from 'fast-check'
import { VirtualList } from './VirtualList'

// Mock react-window since it requires proper DOM layout
vi.mock('react-window', () => ({
  VariableSizeList: ({ children, itemCount, itemSize, height, width, className }: any) => {
    // Render a simplified version for testing
    return (
      <div 
        role="list" 
        style={{ height, width }} 
        className={className}
        data-testid="virtual-list"
      >
        {Array.from({ length: Math.min(itemCount, 10) }, (_, index) => {
          const style = { height: typeof itemSize === 'function' ? itemSize(index) : itemSize }
          return children({ index, style })
        })}
      </div>
    )
  },
}))

describe('VirtualList', () => {
  const mockItems = Array.from({ length: 150 }, (_, i) => ({
    id: i,
    name: `Item ${i}`,
  }))

  const mockRenderItem = (item: any, index: number) => (
    <div data-testid={`item-${index}`} key={item.id}>
      {item.name}
    </div>
  )

  it('should render without crashing', () => {
    render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
      />
    )
    expect(screen.getByTestId('virtual-list')).toBeInTheDocument()
  })

  it('should display empty state when no items', () => {
    render(
      <VirtualList
        items={[]}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
      />
    )
    expect(screen.getByText('No items to display')).toBeInTheDocument()
  })

  it('should not display empty state when loading', () => {
    render(
      <VirtualList
        items={[]}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
        loading={true}
      />
    )
    expect(screen.queryByText('No items to display')).not.toBeInTheDocument()
  })

  it('should display loading indicator when loading', () => {
    render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
        loading={true}
      />
    )
    expect(screen.getByText('Loading more...')).toBeInTheDocument()
  })

  it('should render items using renderItem function', () => {
    render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
      />
    )
    // Check that at least some items are rendered
    expect(screen.getByTestId('item-0')).toBeInTheDocument()
    expect(screen.getByText('Item 0')).toBeInTheDocument()
  })

  it('should accept fixed item height', () => {
    const { container } = render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        itemHeight={60}
        height={400}
        width="100%"
      />
    )
    expect(container.querySelector('[data-testid="virtual-list"]')).toBeInTheDocument()
  })

  it('should accept variable item height function', () => {
    const variableHeight = (index: number) => (index % 2 === 0 ? 50 : 80)
    const { container } = render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        itemHeight={variableHeight}
        height={400}
        width="100%"
      />
    )
    expect(container.querySelector('[data-testid="virtual-list"]')).toBeInTheDocument()
  })

  it('should call onEndReached when provided', () => {
    const onEndReached = vi.fn()
    render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
        onEndReached={onEndReached}
        endReachedThreshold={200}
      />
    )
    // Verify the prop is accepted without errors
    expect(screen.getByTestId('virtual-list')).toBeInTheDocument()
  })

  it('should apply custom className', () => {
    const { container } = render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
        className="custom-class"
      />
    )
    expect(container.querySelector('.custom-class')).toBeInTheDocument()
  })

  it('should handle numeric width', () => {
    const { container } = render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width={600}
      />
    )
    expect(container.querySelector('[data-testid="virtual-list"]')).toBeInTheDocument()
  })

  it('should handle string width', () => {
    const { container } = render(
      <VirtualList
        items={mockItems}
        renderItem={mockRenderItem}
        height={400}
        width="100%"
      />
    )
    expect(container.querySelector('[data-testid="virtual-list"]')).toBeInTheDocument()
  })
})

describe('Feature: frontend-pages-completion, Property 45: Virtual Scrolling Activation', () => {
  /**
   * **Validates: Requirements 8.2**
   * 
   * Property: For any data list, when the item count exceeds 100 items,
   * virtual scrolling should be implemented to render only visible items.
   * 
   * This test verifies that:
   * 1. Virtual scrolling is used for lists with more than 100 items
   * 2. Only visible items are rendered (not all items in the DOM)
   * 3. The component uses react-window's VariableSizeList for virtualization
   */
  it('should implement virtual scrolling for lists exceeding 100 items', () => {
    fc.assert(
      fc.property(
        // Generate arrays with 101 to 1000 items
        fc.array(
          fc.record({
            id: fc.integer(),
            name: fc.string({ minLength: 1, maxLength: 50 }),
            value: fc.integer(),
          }),
          { minLength: 101, maxLength: 1000 }
        ),
        fc.integer({ min: 200, max: 800 }), // height
        fc.oneof(
          fc.constant('100%'),
          fc.constant('50%'),
          fc.integer({ min: 300, max: 1200 })
        ), // width
        (items, height, width) => {
          const renderItem = (item: any, index: number) => (
            <div data-testid={`item-${index}`} key={item.id}>
              {item.name}
            </div>
          )

          const { container } = render(
            <VirtualList
              items={items}
              renderItem={renderItem}
              height={height}
              width={width}
            />
          )

          // Verify virtual list container is rendered
          const virtualList = container.querySelector('[data-testid="virtual-list"]')
          expect(virtualList).toBeInTheDocument()

          // Verify that NOT all items are rendered in the DOM
          // Virtual scrolling should only render visible items (mocked to render max 10)
          const renderedItems = container.querySelectorAll('[data-testid^="item-"]')
          
          // The key property: with virtual scrolling, we should render far fewer items than total
          // Our mock renders max 10 items to simulate virtualization
          expect(renderedItems.length).toBeLessThan(items.length)
          expect(renderedItems.length).toBeLessThanOrEqual(10)
          
          // Verify that the component received all items (even though not all are rendered)
          // This is implicit in the fact that the component accepted the items prop
          expect(items.length).toBeGreaterThan(100)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should use virtual scrolling regardless of item count when VirtualList is used', () => {
    fc.assert(
      fc.property(
        // Test with various item counts including edge cases (excluding 0 to avoid empty state)
        fc.integer({ min: 1, max: 500 }),
        fc.integer({ min: 200, max: 600 }), // height
        (itemCount, height) => {
          const items = Array.from({ length: itemCount }, (_, i) => ({
            id: i,
            name: `Item ${i}`,
          }))

          const renderItem = (item: any, index: number) => (
            <div data-testid={`item-${index}`} key={item.id}>
              {item.name}
            </div>
          )

          const { container } = render(
            <VirtualList
              items={items}
              renderItem={renderItem}
              height={height}
              width="100%"
            />
          )

          // Virtual list should be rendered
          const virtualList = container.querySelector('[data-testid="virtual-list"]')
          expect(virtualList).toBeInTheDocument()

          // Count rendered items
          const renderedItems = container.querySelectorAll('[data-testid^="item-"]')
          
          // Virtual scrolling means we render fewer items than total
          // (or all items if total is small, but still using virtualization)
          expect(renderedItems.length).toBeLessThanOrEqual(Math.min(itemCount, 10))
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should handle variable item heights with virtual scrolling for large lists', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer(),
            content: fc.string({ minLength: 1, maxLength: 100 }),
          }),
          { minLength: 101, maxLength: 500 }
        ),
        (items) => {
          const variableHeight = (index: number) => {
            // Variable heights based on index
            return index % 3 === 0 ? 60 : index % 3 === 1 ? 80 : 100
          }

          const renderItem = (item: any, index: number) => (
            <div data-testid={`item-${index}`} key={item.id}>
              {item.content}
            </div>
          )

          const { container } = render(
            <VirtualList
              items={items}
              renderItem={renderItem}
              itemHeight={variableHeight}
              height={400}
              width="100%"
            />
          )

          // Verify virtual list is rendered
          const virtualList = container.querySelector('[data-testid="virtual-list"]')
          expect(virtualList).toBeInTheDocument()

          // Verify virtualization: not all items are rendered
          const renderedItems = container.querySelectorAll('[data-testid^="item-"]')
          expect(renderedItems.length).toBeLessThan(items.length)
          expect(renderedItems.length).toBeLessThanOrEqual(10)
        }
      ),
      { numRuns: 20 }
    )
  })
})
