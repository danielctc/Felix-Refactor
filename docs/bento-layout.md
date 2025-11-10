# Bento Layout Overview

This document captures the structure, data dependencies, supporting navigation changes, and rollback considerations for the bento-style marketing and dashboard experiences introduced in this change set.

## Landing Page Tiles (`src/pages/Landing.tsx`)
The landing page now renders a responsive grid (`grid auto-rows-[minmax(240px,auto)] gap-6 md:grid-cols-6 lg:grid-cols-12`) of tiles. Each tile maps to one of the following modules:

| Order | Breakpoint span | Purpose | Data dependencies |
| --- | --- | --- | --- |
| 1 | `md:col-span-6 lg:col-span-7 lg:row-span-2` | Hero copy, CTAs, hero stats | CTA URLs from `useAppSettings`, static `heroStats` array |
| 2 | `md:col-span-6 lg:col-span-5 lg:row-span-2` | Primary hero artwork/video | `heroImageUrl`/`heroVideoUrl` from `useAppSettings` rendered via `HeroArtwork` |
| 3 | `md:col-span-6 lg:col-span-5` | Feature highlights | `featureHighlights` definitions (icons and copy) |
| 4 | `md:col-span-6 lg:col-span-4` | Workflow steps | `workflowSteps` definitions |
| 5 | `md:col-span-6 lg:col-span-3` | Secondary imagery tile | `landingSecondaryImageUrl` / `landingSecondaryImageAlt` |
| 6 | `md:col-span-6 lg:col-span-7` | Customer testimonial | Static `testimonial` copy |
| 7 | `md:col-span-6 lg:col-span-5` | Call-to-action tile | CTA handlers (sign in, reports, dashboards) |

The layout gracefully stacks on small screens and preserves the hero stats block inside the hero tile for compact viewports.

## Dashboard Home Tiles (`src/pages/Index.tsx`)
The signed-in homepage now composes a similar grid and relies on layout variants exposed by `DashboardLayout`:

| Order | Breakpoint span | Purpose | Data dependencies |
| --- | --- | --- | --- |
| 1 | `md:col-span-6 lg:col-span-7 lg:row-span-2` | `DashboardHero` welcome tile | Auth context, video guide modal |
| 2 | `md:col-span-6 lg:col-span-5 lg:row-span-2` | Dashboard hero artwork | `dashboardHeroImageUrl` or fallback + `heroVideoUrl` |
| 3 | `md:col-span-6 lg:col-span-7 lg:row-span-2` | Quick starts & templates | `DashboardQuickActions` (limited to featured + four templates) |
| 4 | `md:col-span-6 lg:col-span-5` | Evidence runway imagery | `dashboardSecondaryImageUrl` fallback chain |
| 5 | `md:col-span-6 lg:col-span-7` | Analyst Pick reports | `FeaturedReports` (`analyst_pick`) |
| 6 | `md:col-span-6 lg:col-span-7` | Community Pick reports | `FeaturedReports` (`community_pick`) |
| 7 | `md:col-span-6 lg:col-span-7` | Recent reports | `useReports` (first four entries) |
| 8 | `md:col-span-6 lg:col-span-5` | Partner spotlight advertisement | `AdSlot` (`dashboard-hero`) |

`DashboardLayout` now accepts a `contentClassName` prop so pages can opt into grid layouts without inheriting the default `space-y-*` stack spacing.

### Authenticated Burger Menu

Authenticated users receive an additional menu control that anchors the navigation drawer on smaller screens. The toggle lives inside `DashboardLayout` and reuses the existing shadcn/Radix button and sheet primitives so keyboard focus, aria attributes, and ESC-to-close interactions match the broader design system. The toggle is hidden for anonymous visitors and only renders when the viewport hits the mobile and tablet breakpoints handled by the layout.

## Imagery & Settings
Additional artwork slots are available in the Supabase `app_settings` table and exposed via `useAppSettings`:

- `landing_secondary_image_url` / `landing_secondary_image_alt`
- `dashboard_hero_image_url` / `dashboard_hero_image_alt`
- `dashboard_secondary_image_url` / `dashboard_secondary_image_alt`

`HeroArtwork` accepts a `size` prop (`hero`, `wide`, `square`, `portrait`, `fill`) and a `className` override so tiles can control aspect ratios and shadows. Missing assets fall back to gradient placeholders with descriptive copy.

### Imagery Governance Checklist

1. **Asset sourcing** – Capture aspect ratio and alt-text guidance in the admin handbook so marketing can upload imagery that fits the grid without post-processing.
2. **Performance** – Ensure uploaded assets are compressed and stored with responsive derivatives where possible. Leverage `loading="lazy"` on non-critical tiles to protect LCP.
3. **Fallback styling** – The gradient placeholder copy should reference the tile goal (e.g., "Analyst artwork coming soon") so QA can spot missing images quickly.

## Rollback Notes
1. **Feature toggle** – The previous stacked layouts can be restored by reverting `src/pages/Landing.tsx`, `src/pages/Index.tsx`, `src/components/DashboardHero.tsx`, `src/components/DashboardLayout.tsx`, and related helper updates. No additional feature flagging was introduced; use `git revert` to switch back.
2. **Burger menu guard** – The authenticated burger menu is encapsulated inside `DashboardLayout`; reverting that component automatically removes the control, so no extra flagging is required.
3. **Database migration** – Migration `20251122133000_extend_app_settings_tile_assets.sql` adds nullable columns. Rolling back requires manually dropping the columns (they are added with `IF NOT EXISTS` so re-applying is safe).
4. **Assets** – Populate the new Supabase settings before promoting to production to avoid placeholder gradients. The app degrades gracefully if fields are null.

## Testing Checklist
- `npm run lint`
- `npm run typecheck`
- Responsive smoke test (mobile → desktop) for landing and dashboard grids
- Verify CTA navigation and partner advertisement slot rendering

Refer to this document when iterating on tile order, adding new imagery, or preparing a rollback.
