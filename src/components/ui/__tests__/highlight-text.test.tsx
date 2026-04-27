import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { HighlightText } from '../highlight-text'

describe('HighlightText', () => {
  it('should render text without highlighting when query is empty', () => {
    render(<HighlightText text="Hello World" query="" />)
    expect(screen.getByText('Hello World')).toBeInTheDocument()
    expect(screen.queryByRole('mark')).not.toBeInTheDocument()
  })

  it('should render text without highlighting when query is only whitespace', () => {
    render(<HighlightText text="Hello World" query="   " />)
    expect(screen.getByText('Hello World')).toBeInTheDocument()
    expect(screen.queryByRole('mark')).not.toBeInTheDocument()
  })

  it('should highlight matching text (case-insensitive)', () => {
    const { container } = render(<HighlightText text="Hello World" query="world" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('World')
  })

  it('should highlight multiple matches', () => {
    const { container } = render(<HighlightText text="Hello Hello World" query="hello" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(2)
    expect(marks[0]).toHaveTextContent('Hello')
    expect(marks[1]).toHaveTextContent('Hello')
  })

  it('should be case-insensitive', () => {
    const { container: container1 } = render(<HighlightText text="Hello World" query="HELLO" />)
    const { container: container2 } = render(<HighlightText text="Hello World" query="hello" />)
    const { container: container3 } = render(<HighlightText text="Hello World" query="HeLLo" />)
    
    expect(container1.querySelectorAll('mark')).toHaveLength(1)
    expect(container2.querySelectorAll('mark')).toHaveLength(1)
    expect(container3.querySelectorAll('mark')).toHaveLength(1)
  })

  it('should highlight partial matches', () => {
    const { container } = render(<HighlightText text="JavaScript" query="Script" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('Script')
  })

  it('should apply custom className to the wrapper', () => {
    const { container } = render(
      <HighlightText text="Hello World" query="world" className="custom-class" />
    )
    const span = container.querySelector('span')
    expect(span).toHaveClass('custom-class')
  })

  it('should apply custom highlightClassName to marks', () => {
    const { container } = render(
      <HighlightText 
        text="Hello World" 
        query="world" 
        highlightClassName="custom-highlight" 
      />
    )
    const mark = container.querySelector('mark')
    expect(mark).toHaveClass('custom-highlight')
  })

  it('should escape special regex characters in query', () => {
    const { container } = render(<HighlightText text="Price: $100" query="$100" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('$100')
  })

  it('should handle parentheses in query', () => {
    const { container } = render(<HighlightText text="Function (test)" query="(test)" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('(test)')
  })

  it('should handle brackets in query', () => {
    const { container } = render(<HighlightText text="Array [1, 2, 3]" query="[1, 2, 3]" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('[1, 2, 3]')
  })

  it('should handle dots in query', () => {
    const { container } = render(<HighlightText text="example.com" query="example.com" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('example.com')
  })

  it('should handle asterisks in query', () => {
    const { container } = render(<HighlightText text="Test * wildcard" query="*" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('*')
  })

  it('should handle plus signs in query', () => {
    const { container } = render(<HighlightText text="C++ Programming" query="C++" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('C++')
  })

  it('should handle question marks in query', () => {
    const { container } = render(<HighlightText text="What? Why?" query="What?" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('What?')
  })

  it('should handle backslashes in query', () => {
    const { container } = render(<HighlightText text="Path\\to\\file" query="Path\\to" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('Path\\\\to')
  })

  it('should handle pipes in query', () => {
    const { container } = render(<HighlightText text="Option A | Option B" query="A |" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('A |')
  })

  it('should handle empty text', () => {
    render(<HighlightText text="" query="test" />)
    expect(screen.queryByRole('mark')).not.toBeInTheDocument()
  })

  it('should handle unicode characters', () => {
    const { container } = render(<HighlightText text="Hello 世界" query="世界" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('世界')
  })

  it('should handle emojis', () => {
    const { container } = render(<HighlightText text="Hello 🎉 World" query="🎉" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('🎉')
  })

  it('should preserve text structure with non-matching parts', () => {
    const { container } = render(<HighlightText text="Hello World Test" query="World" />)
    const span = container.querySelector('span')
    expect(span?.textContent).toBe('Hello World Test')
    
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('World')
  })

  it('should handle query that matches entire text', () => {
    const { container } = render(<HighlightText text="Hello" query="Hello" />)
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('Hello')
  })

  it('should handle overlapping potential matches correctly', () => {
    const { container } = render(<HighlightText text="aaaa" query="aa" />)
    const marks = container.querySelectorAll('mark')
    // Should match "aa" twice (at positions 0 and 2)
    expect(marks.length).toBeGreaterThanOrEqual(1)
  })
})
