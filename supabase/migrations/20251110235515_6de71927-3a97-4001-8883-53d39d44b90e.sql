-- Optimize bento layout to eliminate gaps and create balanced grid
-- The grid is 12 columns wide, so we need to ensure each row adds up to 12

-- Row 1-2: hero-welcome (7) + hero-video (5) = 12 ✓
-- Row 3-4: evidence-runway (7, 2 rows) + quick-start-templates (5, 2 rows) = 12
-- Row 5: analyst-pick (7) + analytics-snapshot (5) = 12
-- Row 6: community-pick (7) + getting-started (5) = 12
-- Row 7: recent-reports (7) + partner-spotlight (5) = 12

UPDATE bento_layout SET grid_span = 'lg:col-span-7 lg:row-span-2' WHERE component_id = 'evidence-runway';
UPDATE bento_layout SET grid_span = 'lg:col-span-5 lg:row-span-2' WHERE component_id = 'quick-start-templates';
UPDATE bento_layout SET grid_span = 'lg:col-span-7' WHERE component_id = 'analyst-pick';
UPDATE bento_layout SET grid_span = 'lg:col-span-5' WHERE component_id = 'analytics-snapshot';