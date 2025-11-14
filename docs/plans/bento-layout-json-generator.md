# Bento Layout JSON Generator Plan

## Goal & Constraints
- Mirror the Report Layout Designer’s output, which stores each layout as a 12-column `page_structure` plus a Supabase-backed list of components with IDs, config, data sources, grid positions, and styling fields.
- Respect the `ReportBentoComponent` schema (type, config, data_source, `grid_position` spans, `styling` tokens) and the allowed `ComponentType` values from the layout typings.
- Honor the designer’s Tailwind-based 12-column grid conventions (`grid grid-cols-12` with `col-span-${n}`) so generated layouts drop into the existing canvas without reflow issues.
- Limit styling outputs to the controls exposed in the Component Config Panel—background, border, border radius, padding, and shadow—so templates stay editable in the UI.
- Keep copy and visualization specs within what the Bento renderer can display (text fields, chart placeholders, tables, metrics, dividers, images) while leaning on the Thesys preview path for richer formatting and interactive components.

## Phase 1 – Schema Reverse Engineering
1. **Extract baseline templates**
   - Use “Save as Template” in the designer to capture representative component mixes; the dialog reports how many components are captured and pipes the array to Supabase via `useSaveLayoutTemplate`.
   - Load existing templates to inspect `layout_data` arrays and confirm required keys/orderings before using them as exemplars.
2. **Document component defaults**
   - Build a dictionary from the component library’s hard-coded items (type, default grid spans, default config) and append any Supabase-driven entries fetched into the library view.
   - Capture acceptable `component_type` strings and optional properties directly from the shared typings for prompt and validator reference.
3. **Map styling tokens**
   - Enumerate which styling sliders/toggles the editor exposes so the generator sticks to editable values (hex colors, pixel radii/padding, boolean shadow).

## Phase 2 – Source Document Preparation
- Build a lightweight ingestion script that converts uploaded reports (PDF/Word/Markdown) into hierarchical outlines (sections, subsections, paragraphs, figures).
- Annotate blocks with desired component suggestions (e.g., “KPI table,” “two-column insight + chart”) to guide the model’s layout reasoning.

## Phase 3 – Prompt & Output Design
1. **Schema contract**
   - Provide the model a strict JSON schema mirroring `ReportBentoComponent`, including nested `grid_position`, `data_source`, and `styling` objects plus the enumerated `component_type` values.
2. **Instructional rubrics**
   - Define heuristics for mapping outline nodes to component types, using the library defaults for width/height as safe starting points.
   - Include exemplar pairs: document excerpt → finalized `layout_data` array.
3. **Token budgeting**
   - Instruct the model to keep text blocks within team-approved word counts, noting that the Bento renderer displays plain strings while rich markdown remains exclusive to Thesys previews.

## Phase 4 – Post-processing & Validation
- Implement a validator that enforces numeric ranges (`col_span` 1–12, `row_span` ≥1) and normalizes styling units to px strings, aligning with the canvas logic that clamps spans and multiplies row heights by 80px.
- Reject or auto-correct styling keys outside the supported set before storing the template.
- Confirm each component has a `component_type` recognized by the renderer to avoid the “Unknown component type” fallback.

## Phase 5 – Integration with Report Builder
1. **Template persistence**
   - Push validated arrays to `layout_templates.layout_data` via the existing mutation or Supabase RPC so they appear in the template gallery immediately.
2. **Editor ingestion**
   - Add an “Import JSON” affordance that reuses the designer’s `setComponents` state once the payload passes validation, leveraging existing drag/drop and config panels.
3. **Runtime application**
   - Keep the `useApplyLayoutTemplate` workflow intact so applying a template writes normalized rows into `bento_layout` with ordered `display_order` values.

## Phase 6 – QA & Iteration
- Smoke-test new templates in the designer canvas to ensure drag/drop, duplication, and configuration remain functional.
- Render finished templates in the Bento report view to verify spacing, card styling, and placeholder charts render as expected.
- Provide an optional Thesys preview by translating the generated layout into the richer component tree for visual parity comparisons.
- Collect feedback on component balance and iterate on prompt instructions and preprocessing heuristics using newly curated examples.

## Deliverables
- Schema reference doc (JSON schema + component dictionary).
- Prompt template with exemplar inputs/outputs.
- Validation utility (TypeScript or Python) with unit tests against captured templates.
- CLI or UI workflow for uploading documents and downloading validated Bento layout JSON.
- QA checklist covering designer editing, Supabase persistence, and runtime rendering.
