import { describe, it, expect } from 'vitest'
import * as charts from '../index'

/**
 * Code Splitting Tests
 * 
 * **Feature: frontend-pages-completion, Property 52: Code Splitting**
 * **Validates: Requirements 8.10**
 * 
 * These tests verify that chart components are properly lazy-loaded
 * to reduce initial bundle size and improve performance.
 */
describe('Feature: frontend-pages-completion, Property 52: Code Splitting', () => {
  it('should export lazy-loaded chart components', () => {
    // Verify that chart components are exported
    expect(charts.ScoreGauge).toBeDefined()
    expect(charts.TrendChart).toBeDefined()
    expect(charts.CommitChart).toBeDefined()
    expect(charts.HeatmapChart).toBeDefined()
  })

  it('should export chart components as lazy components', () => {
    // Lazy components have a $$typeof property with Symbol(react.lazy)
    // We can check if they're lazy by verifying they're not regular functions
    expect(typeof charts.ScoreGauge).toBe('object')
    expect(typeof charts.TrendChart).toBe('object')
    expect(typeof charts.CommitChart).toBe('object')
    expect(typeof charts.HeatmapChart).toBe('object')
  })

  it('should have ChartSuspense wrapper available', () => {
    expect(charts.ChartSuspense).toBeDefined()
    expect(typeof charts.ChartSuspense).toBe('function')
  })
})
