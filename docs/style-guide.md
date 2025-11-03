# Canvas Lens Style Guide

This document captures the core visual theming rules and page-level overrides for the Canvas Lens dashboard.

## Global theming tokens
- `src/index.css` defines the root CSS custom properties for colors (`--primary`, `--secondary`, `--accent`, chart palettes, etc.) and font stacks (`--font-sans`, `--font-heading`, `--font-mono`).
- Both light and dark themes map to those tokens. Updating a token changes the appearance of every generated report, including charts rendered through Recharts, without touching component code.

## Reports page overrides
To restyle only the reports listing views without impacting the rest of the application:

1. Pass a distinctive wrapper class (for example, `"reports-page"`) to the `DashboardPage` component in the reports route.
2. Define overrides in a Tailwind layer (e.g., `@layer components` within `src/index.css`) that target `.reports-page` and its descendants for typography, spacing, or color adjustments.
3. Adjust the Tailwind utility strings used inside `ReportsGrid.tsx` to tweak report card backgrounds, borders, and badges. These components render exclusively on the reports page, so the changes stay scoped there.
4. Create additional utility variants or helper components inside the reports module when multiple card styles are needed, applying them conditionally while keeping the overrides local to the page.

Following these steps keeps the reports experience visually distinct while the rest of the dashboard continues to rely on the shared design tokens.
