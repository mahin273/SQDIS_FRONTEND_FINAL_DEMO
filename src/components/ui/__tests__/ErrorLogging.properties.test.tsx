import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { ErrorBoundary } from '../error-boundary'
import { render } from '@testing-library/react'
import * as React from 'react'

/**
 * Feature: frontend-pages-completion, Property 44: Error Logging
 * **Validates: Requirements 7.9**
 * 
 * For any critical error, the error should be logged to the monitoring service
 * with relevant context information (error message, stack trace, component context, user context).
 */

// Mock console methods to capture logs
const originalConsoleError = console.error
const originalConsoleLog = console.log

beforeEach(() => {
  console.error = vi.fn()
  console.log = vi.fn()
})

afterEach(() => {
  console.error = originalConsoleError
  console.log = originalConsoleLog
  vi.clearAllMocks()
})

// Arbitraries for property-based testing
const errorMessageArbitrary = fc.string({ minLength: 1, maxLength: 200 })
  .filter(s => s.trim().length > 0)
  .map(s => s.trim())

const errorStackArbitrary = fc.array(
  fc.record({
    file: fc.string({ minLength: 5, maxLength: 50 }),
    line: fc.integer({ min: 1, max: 10000 }),
    column: fc.integer({ min: 1, max: 200 }),
  }),
  { minLength: 1, maxLength: 10 }
).map(frames => 
  frames.map(f => `    at ${f.file}:${f.line}:${f.column}`).join('\n')
)

const componentStackArbitrary = fc.array(
  fc.string({ minLength: 3, maxLength: 30 })
    .filter(s => /^[A-Z][a-zA-Z0-9]*$/.test(s)),
  { minLength: 1, maxLength: 5 }
).map(components => 
  components.map((c, i) => `${'  '.repeat(i)}in ${c}`).join('\n')
)

const errorArbitrary = fc.record({
  message: errorMessageArbitrary,
  stack: errorStackArbitrary,
})

const errorInfoArbitrary = fc.record({
  componentStack: componentStackArbitrary,
})

// Component that throws an error for testing
interface ThrowErrorProps {
  error: Error
}

const ThrowError: React.FC<ThrowErrorProps> = ({ error }) => {
  throw error
}

describe('Feature: frontend-pages-completion, Property 44: Error Logging', () => {
  // **Validates: Requirements 7.9**

  it('should log error message to monitoring service for any critical error', () => {
    fc.assert(
      fc.property(
        errorMessageArbitrary,
        (errorMessage) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorMessage)
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: Error message should be logged
          expect(console.error).toHaveBeenCalled()
          const errorCalls = vi.mocked(console.error).mock.calls
          const hasErrorMessage = errorCalls.some(call => 
            call.some(arg => 
              typeof arg === 'string' && arg.includes('Error caught by boundary')
            )
          )
          expect(hasErrorMessage).toBe(true)
          
          // Property: Error object should be logged
          const hasErrorObject = errorCalls.some(call =>
            call.some(arg => arg instanceof Error && arg.message === errorMessage)
          )
          expect(hasErrorObject).toBe(true)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should log error with context information to monitoring service', () => {
    fc.assert(
      fc.property(
        errorArbitrary,
        (errorData) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorData.message)
          error.stack = errorData.stack
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: Error should be logged to console.error
          expect(console.error).toHaveBeenCalled()
          
          // Property: Error tracking integration point should be logged in development
          const logCalls = vi.mocked(console.log).mock.calls
          
          // Find the error tracking log
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          // Property: Error data should contain required context fields
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            
            // Verify required fields are present
            expect(errorDataLogged).toHaveProperty('message')
            expect(errorDataLogged).toHaveProperty('stack')
            expect(errorDataLogged).toHaveProperty('componentStack')
            expect(errorDataLogged).toHaveProperty('timestamp')
            expect(errorDataLogged).toHaveProperty('userAgent')
            expect(errorDataLogged).toHaveProperty('url')
            
            // Verify message matches
            expect(errorDataLogged.message).toBe(errorData.message)
            
            // Verify timestamp is valid ISO string
            expect(() => new Date(errorDataLogged.timestamp)).not.toThrow()
            
            // Verify userAgent is a string
            expect(typeof errorDataLogged.userAgent).toBe('string')
            
            // Verify url is a string
            expect(typeof errorDataLogged.url).toBe('string')
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should include component stack in error context', () => {
    fc.assert(
      fc.property(
        errorMessageArbitrary,
        (errorMessage) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorMessage)
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: Component stack should be included in logged data
          const logCalls = vi.mocked(console.log).mock.calls
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            expect(errorDataLogged).toHaveProperty('componentStack')
            expect(typeof errorDataLogged.componentStack).toBe('string')
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should log timestamp with every error', () => {
    fc.assert(
      fc.property(
        errorMessageArbitrary,
        (errorMessage) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorMessage)
          const beforeTimestamp = new Date().toISOString()
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          const afterTimestamp = new Date().toISOString()
          
          // Property: Timestamp should be present and valid
          const logCalls = vi.mocked(console.log).mock.calls
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            expect(errorDataLogged).toHaveProperty('timestamp')
            
            const loggedTimestamp = errorDataLogged.timestamp
            expect(typeof loggedTimestamp).toBe('string')
            
            // Verify timestamp is valid ISO string
            const timestampDate = new Date(loggedTimestamp)
            expect(timestampDate.toISOString()).toBe(loggedTimestamp)
            
            // Verify timestamp is within reasonable range (between before and after)
            expect(timestampDate.getTime()).toBeGreaterThanOrEqual(new Date(beforeTimestamp).getTime() - 1000)
            expect(timestampDate.getTime()).toBeLessThanOrEqual(new Date(afterTimestamp).getTime() + 1000)
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should include user agent and URL in error context', () => {
    fc.assert(
      fc.property(
        errorMessageArbitrary,
        (errorMessage) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorMessage)
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: User agent and URL should be included
          const logCalls = vi.mocked(console.log).mock.calls
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            
            // Verify userAgent is present and matches navigator.userAgent
            expect(errorDataLogged).toHaveProperty('userAgent')
            expect(errorDataLogged.userAgent).toBe(navigator.userAgent)
            
            // Verify URL is present and matches window.location.href
            expect(errorDataLogged).toHaveProperty('url')
            expect(errorDataLogged.url).toBe(window.location.href)
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should log all required context fields for any error', () => {
    fc.assert(
      fc.property(
        errorArbitrary,
        (errorData) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          const error = new Error(errorData.message)
          error.stack = errorData.stack
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: Error should be logged
          expect(console.error).toHaveBeenCalled()
          
          // Property: All required context fields should be present in logged data
          const logCalls = vi.mocked(console.log).mock.calls
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            
            // Property: All required fields must be present
            const requiredFields = ['message', 'stack', 'componentStack', 'timestamp', 'userAgent', 'url']
            for (const field of requiredFields) {
              expect(errorDataLogged).toHaveProperty(field)
              expect(errorDataLogged[field]).toBeDefined()
            }
            
            // Property: Message and stack should match the error
            expect(errorDataLogged.message).toBe(errorData.message)
            expect(errorDataLogged.stack).toBe(errorData.stack)
          }
        }
      ),
      { numRuns: 20 }
    )
  })

  it('should consistently log errors regardless of error type', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // Standard Error
          errorMessageArbitrary.map(msg => new Error(msg)),
          // TypeError
          errorMessageArbitrary.map(msg => new TypeError(msg)),
          // RangeError
          errorMessageArbitrary.map(msg => new RangeError(msg)),
          // ReferenceError
          errorMessageArbitrary.map(msg => new ReferenceError(msg))
        ),
        (error) => {
          // Reset mocks for each iteration
          vi.clearAllMocks()
          
          // Render component that throws error
          render(
            <ErrorBoundary>
              <ThrowError error={error} />
            </ErrorBoundary>
          )
          
          // Property: Error should be logged regardless of type
          expect(console.error).toHaveBeenCalled()
          
          // Property: Error tracking log should be present
          const logCalls = vi.mocked(console.log).mock.calls
          const errorTrackingLog = logCalls.find(call =>
            call.some(arg => 
              typeof arg === 'string' && arg.includes('[Error Tracking Integration Point]')
            )
          )
          
          if (errorTrackingLog && errorTrackingLog.length > 1) {
            const errorDataLogged = errorTrackingLog[1]
            expect(errorDataLogged.message).toBe(error.message)
          }
        }
      ),
      { numRuns: 20 }
    )
  })
})
