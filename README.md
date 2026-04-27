# SQDIS Frontend

React-based web application for the Software Quality & Developer Intelligence System (SQDIS). Built with TypeScript, Vite, and modern React patterns.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Development](#development)
- [Testing](#testing)
- [Key Pages](#key-pages)
- [Shared Components](#shared-components)
- [Performance Optimizations](#performance-optimizations)
- [Accessibility](#accessibility)
- [Build & Deployment](#build--deployment)

## Features

### Developer Profile Page
- **Comprehensive Metrics**: View DQS scores, commit history, review statistics, and team memberships
- **Commit History**: Filterable and paginated commit table with classification badges
- **DQS Trends**: Interactive charts with configurable time periods (week, month, quarter, year)
- **Review Statistics**: Detailed breakdown of review metrics, turnaround times, and approval rates
- **Team Memberships**: Display all teams with role indicators (Member/Lead)
- **SHAP Explanations**: Visual breakdown of DQS score factors

### Release Detail Page
- **Sprint Metrics**: Comprehensive sprint-level metrics within release context
- **Readiness Gauge**: Color-coded release readiness score with visual indicators
- **Aggregated Metrics**: Total commits, average DQS, bug counts, and test pass rates
- **Commit Grouping**: Commits organized by sprint with classification distribution
- **Sprint Navigation**: Direct links to sprint detail pages
- **Commit Details**: Modal view for detailed commit information
- **Export Functionality**: Download release data in CSV or JSON format

### Leaderboard Page
- **Advanced Filtering**: Filter by team, time period, and developer status
- **Multi-Column Sorting**: Sort by DQS, commits, reviews, PR merge rate, and streak
- **Real-Time Search**: Instant filtering as you type
- **Team Comparison**: Side-by-side comparison modal with charts
- **Rank Animations**: Smooth transitions for rank changes
- **Export Options**: Download leaderboard data with current filters applied
- **Responsive Design**: Optimized for mobile, tablet, and desktop

### Onboarding Page
- **Progress Tracking**: Visual progress indicators for all onboarding developers
- **Milestone Management**: Track milestone achievements with completion status
- **Mentor Assignment**: Assign mentors with workload and availability information
- **Checklist Management**: Detailed checklist items with completion dates
- **At-Risk Highlighting**: Visual indicators for developers needing attention
- **Summary Statistics**: Overview cards showing counts by status
- **Advanced Filtering**: Filter by status, team, and mentor assignment

### Shared Features
- **Dark Mode**: Consistent dark theme across all pages
- **Accessibility**: WCAG 2.1 AA compliant with keyboard navigation and screen reader support
- **Performance**: Virtual scrolling, lazy loading, and code splitting
- **Error Handling**: Comprehensive error boundaries with retry functionality
- **Loading States**: Skeleton loaders for better perceived performance
- **Responsive Design**: Mobile-first design that works on all screen sizes

## Tech Stack

| Category | Technology | Purpose |
|----------|------------|---------|
| **Core** | React 19 | UI framework |
| | TypeScript 5.9 | Type safety |
| | Vite 7 | Build tool & dev server |
| **Styling** | Tailwind CSS 4 | Utility-first CSS |
| | class-variance-authority | Component variants |
| | clsx & tailwind-merge | Class name utilities |
| **State** | Zustand 5 | Global state management |
| | TanStack Query 5 | Server state & caching |
| **Routing** | React Router 7 | Client-side routing |
| **UI/UX** | Framer Motion 12 | Animations |
| | Lucide React | Icon library |
| | Recharts 3 | Data visualization |
| | react-window 2 | Virtual scrolling |
| **Data** | Axios 1.13 | HTTP client |
| | date-fns 4 | Date utilities |
| | Socket.io Client 4 | WebSocket connection |
| **Testing** | Vitest 4 | Unit testing |
| | React Testing Library 16 | Component testing |
| | Playwright 1.57 | E2E testing |
| | fast-check 4 | Property-based testing |
| | jest-axe 10 | Accessibility testing |

## Project Structure

```
frontend/
├── src/
│   ├── components/              # Reusable components
│   │   ├── ui/                 # Base UI components (Button, Card, Input, etc.)
│   │   ├── charts/             # Chart components (LineChart, BarChart, Gauge)
│   │   ├── shared/             # Shared feature components
│   │   │   ├── ExportButton.tsx
│   │   │   ├── VirtualList.tsx
│   │   │   └── ComparisonModal.tsx
│   │   └── layout/             # Layout components (Header, Sidebar, Footer)
│   │
│   ├── pages/                   # Page components
│   │   ├── DeveloperProfilePage/
│   │   │   ├── DeveloperProfilePage.tsx
│   │   │   ├── CommitHistoryTable.tsx
│   │   │   ├── CommitFilters.tsx
│   │   │   └── ReviewStatsCard.tsx
│   │   ├── ReleaseDetailPage/
│   │   │   ├── ReleaseDetailPage.tsx
│   │   │   ├── SprintMetricsCard.tsx
│   │   │   ├── CommitGroupBySprintCard.tsx
│   │   │   └── ReadinessGauge.tsx
│   │   ├── LeaderboardPage/
│   │   │   ├── LeaderboardPage.tsx
│   │   │   ├── FilterBar.tsx
│   │   │   └── LeaderboardTable.tsx
│   │   └── OnboardingPage/
│   │       ├── OnboardingPage.tsx
│   │       ├── OnboardingDeveloperCard.tsx
│   │       ├── EnhancedChecklistItems.tsx
│   │       └── AssignMentorModal.tsx
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── useDebounce.ts
│   │   ├── usePagination.ts
│   │   ├── useVirtualScroll.ts
│   │   └── useExport.ts
│   │
│   ├── services/                # API service layer
│   │   ├── api.ts              # Axios instance
│   │   ├── developerService.ts
│   │   ├── releaseService.ts
│   │   ├── leaderboardService.ts
│   │   └── onboardingService.ts
│   │
│   ├── stores/                  # Zustand stores
│   │   ├── authStore.ts
│   │   ├── themeStore.ts
│   │   └── notificationStore.ts
│   │
│   ├── types/                   # TypeScript type definitions
│   │   ├── developer.ts
│   │   ├── release.ts
│   │   ├── leaderboard.ts
│   │   └── onboarding.ts
│   │
│   ├── utils/                   # Utility functions
│   │   ├── export.ts           # CSV/JSON export utilities
│   │   ├── filtering.ts        # Filter logic
│   │   ├── sorting.ts          # Sort utilities
│   │   └── formatting.ts       # Data formatting
│   │
│   ├── App.tsx                  # Root component
│   ├── main.tsx                # Entry point
│   └── index.css               # Global styles
│
├── e2e/                         # Playwright E2E tests
├── public/                      # Static assets
├── docs/                        # Additional documentation
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
└── README.md                    # This file
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at http://localhost:5173

### Environment Variables

Create a `.env` file in the frontend directory:

```bash
# API Configuration
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=http://localhost:3000

# Feature Flags (optional)
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_DEBUG=false
```

## Development

### Available Scripts

```bash
# Development server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Run unit tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e

# Run E2E tests with UI
npm run test:e2e:ui
```

### Code Style

This project uses ESLint for code quality. Run `npm run lint` to check for issues.

### Hot Module Replacement (HMR)

Vite provides fast HMR out of the box. Changes to React components will be reflected instantly without losing component state.

## Testing

### Unit & Integration Tests

We use Vitest and React Testing Library for component testing:

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

**Coverage Requirements:**
- Page components: 80% minimum
- Reusable components: 90% minimum
- Utility functions: 95% minimum

### Property-Based Tests

We use fast-check for property-based testing to verify universal properties:

```typescript
// Example property test
import fc from 'fast-check'
import { render, screen } from '@testing-library/react'

it('should filter commits correctly for any filter criteria', () => {
  fc.assert(
    fc.property(
      fc.array(commitArbitrary),
      fc.record({ classification: fc.option(fc.array(...)) }),
      (commits, filters) => {
        render(<CommitHistoryTable commits={commits} filters={filters} />)
        // Verify filtering logic
      }
    ),
    { numRuns: 100 }
  )
})
```

### E2E Tests

We use Playwright for end-to-end testing:

```bash
# Run E2E tests
npm run test:e2e

# Run with UI mode
npm run test:e2e:ui

# Run specific test file
npx playwright test e2e/developer-profile.spec.ts
```

### Accessibility Tests

We use jest-axe to ensure WCAG 2.1 AA compliance:

```typescript
import { axe, toHaveNoViolations } from 'jest-axe'

expect.extend(toHaveNoViolations)

it('should have no accessibility violations', async () => {
  const { container } = render(<MyComponent />)
  const results = await axe(container)
  expect(results).toHaveNoViolations()
})
```

## Key Pages

### Developer Profile Page

**Location:** `src/pages/DeveloperProfilePage/`

**Features:**
- Commit history with filtering by classification, date range, and repository
- Paginated table with configurable page size
- DQS trend charts with time period selection
- Review statistics with detailed metrics
- Team membership display with role badges
- SHAP explanation breakdown

**Key Components:**
- `CommitHistoryTable` - Paginated commit display
- `CommitFilters` - Filter controls
- `ReviewStatsCard` - Review metrics visualization
- `ScoreHistoryChart` - DQS trend chart

### Release Detail Page

**Location:** `src/pages/ReleaseDetailPage/`

**Features:**
- Sprint metrics cards with detailed breakdowns
- Readiness gauge with color-coded indicators
- Aggregated release metrics
- Commits grouped by sprint
- Export functionality

**Key Components:**
- `SprintMetricsCard` - Sprint-level metrics
- `CommitGroupBySprintCard` - Grouped commit display
- `ReadinessGauge` - Visual readiness indicator
- `CommitDetailModal` - Detailed commit view

### Leaderboard Page

**Location:** `src/pages/LeaderboardPage/`

**Features:**
- Advanced filtering (team, period, status)
- Multi-column sorting
- Real-time search
- Team comparison modal
- Rank change animations
- Export functionality

**Key Components:**
- `FilterBar` - Advanced filter controls
- `LeaderboardTable` - Sortable leaderboard display
- `ComparisonModal` - Side-by-side comparison

### Onboarding Page

**Location:** `src/pages/OnboardingPage/`

**Features:**
- Progress tracking with visual indicators
- Milestone achievement display
- Mentor assignment with availability
- Checklist management
- At-risk developer highlighting
- Summary statistics

**Key Components:**
- `OnboardingDeveloperCard` - Developer progress card
- `EnhancedChecklistItems` - Checklist management
- `AssignMentorModal` - Mentor assignment interface

## Shared Components

### ExportButton

Export data to CSV or JSON format with current filters applied.

```typescript
<ExportButton
  data={leaderboardData}
  filename="leaderboard-export"
  format="csv"
  columns={['name', 'dqs', 'commits', 'reviews']}
/>
```

### VirtualList

High-performance virtual scrolling for large lists (100+ items).

```typescript
<VirtualList
  items={commits}
  itemHeight={60}
  renderItem={(commit) => <CommitRow commit={commit} />}
/>
```

### ComparisonModal

Side-by-side comparison of developers or teams with charts.

```typescript
<ComparisonModal
  isOpen={isOpen}
  onClose={handleClose}
  entities={[developer1, developer2]}
  type="developer"
/>
```

## Performance Optimizations

### Virtual Scrolling

Lists with 100+ items use react-window for virtual scrolling, rendering only visible items.

### Code Splitting

Routes are lazy-loaded to reduce initial bundle size:

```typescript
const DeveloperProfilePage = lazy(() => import('./pages/DeveloperProfilePage'))
```

### Memoization

Expensive computations and components use React.memo, useMemo, and useCallback:

```typescript
const sortedData = useMemo(() => sortData(data, sortField), [data, sortField])
```

### Debouncing

Search and filter inputs are debounced to reduce unnecessary API calls:

```typescript
const debouncedSearch = useDebounce(searchQuery, 300)
```

### Image Lazy Loading

Images below the fold use native lazy loading:

```typescript
<img src={avatar} loading="lazy" alt="Developer avatar" />
```

### Caching

TanStack Query provides intelligent caching with stale-while-revalidate:

```typescript
const { data } = useQuery({
  queryKey: ['developer', id],
  queryFn: () => fetchDeveloper(id),
  staleTime: 5 * 60 * 1000, // 5 minutes
})
```

## Accessibility

### WCAG 2.1 AA Compliance

All pages meet WCAG 2.1 AA standards:

- **Keyboard Navigation**: All interactive elements are keyboard accessible
- **Focus Indicators**: Visible focus indicators on all focusable elements
- **ARIA Labels**: Appropriate ARIA labels and semantic HTML
- **Color Contrast**: Minimum 4.5:1 contrast ratio for text
- **Screen Reader Support**: Tested with NVDA and VoiceOver
- **Alternative Text**: Text alternatives for all charts and images

### Keyboard Shortcuts

- `Tab` / `Shift+Tab` - Navigate between elements
- `Enter` / `Space` - Activate buttons and links
- `Escape` - Close modals and dropdowns
- `Arrow Keys` - Navigate within lists and tables

### Screen Reader Support

All components include appropriate ARIA attributes:

```typescript
<button
  aria-label="Export leaderboard data"
  aria-describedby="export-description"
>
  Export
</button>
```

## Build & Deployment

### Production Build

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

The build output will be in the `dist/` directory.

### Docker Deployment

```bash
# Build Docker image
docker build -t sqdis-frontend .

# Run container
docker run -p 80:80 sqdis-frontend
```

### Environment-Specific Builds

```bash
# Development build
npm run build -- --mode development

# Staging build
npm run build -- --mode staging

# Production build
npm run build -- --mode production
```

### Build Optimization

The production build includes:
- Minification and tree-shaking
- Code splitting by route
- Asset optimization (images, fonts)
- Source maps for debugging
- Gzip compression

### Performance Metrics

Target metrics for production:
- First Contentful Paint (FCP): < 1.5s
- Largest Contentful Paint (LCP): < 2.5s
- Time to Interactive (TTI): < 3.5s
- Cumulative Layout Shift (CLS): < 0.1

## Additional Documentation

- [Code Splitting Implementation](./CODE_SPLITTING.md)
- [Dark Mode Verification](./DARK_MODE_VERIFICATION.md)
- [Memoization Implementation](./MEMOIZATION_IMPLEMENTATION.md)
- [Mobile Adaptations](./MOBILE_ADAPTATIONS.md)

## Contributing

1. Follow the existing code style and patterns
2. Write tests for new features
3. Ensure accessibility compliance
4. Update documentation as needed
5. Run linter and tests before committing

## License

Proprietary - All rights reserved
