# Custom GPT Project Playbook

## Context
- Bento layouts display curated components on a 12-column grid with limited styling and content primitives, while the Thesys renderer powers the rich, Markdown-enabled preview experience.
- The designer already saves and loads template JSON through Supabase mutations, so a GPT that emits this structure can plug directly into the existing workflow.

## Shared Resources
- **Schema reference:** `ReportBentoComponent` interface and `ComponentType` union for validation and prompt grounding.
- **Component dictionary:** Default configs and spans from the component library plus any Supabase-backed entries surfaced in the UI.
- **Template operations:** Existing save/apply/delete mutations (`useSaveLayoutTemplate`, `useApplyLayoutTemplate`, `useDeleteLayoutTemplate`) for persistence and rollout.
- **Editor touchpoints:** Save/Load dialogs and the canvas interactions used by stakeholders when reviewing GPT outputs.

## Prompt Framework
1. **System message**
   - Define the JSON contract (array of components) with strict property names/types taken from the schema reference.
   - Reiterate allowed component types and default spans from the library to bias the model toward supported building blocks.
2. **User template**
   - Supply the processed document outline (headings, summaries, visuals) plus any manual annotations (e.g., “prefer two-column layout here”).
   - Include guardrails on text length and styling knobs aligned with the config panel controls.
3. **Few-shot examples**
   - Provide at least 3 fully worked pairs: document excerpt → `layout_data` array exported from the designer, highlighting how grid spans map to content emphasis.

## Workflow
1. **Preparation**
   - Curate and version exemplar templates via the designer’s Save Template flow; store them in a shared folder for prompt updates.
2. **Generation**
   - Upload the target document to the preprocessing tool, send the outline + guidelines to the custom GPT, and capture the JSON response.
3. **Validation**
   - Run automated checks that enforce schema compliance, grid limits, and styling constraints before any human review.
4. **Review**
   - Import the validated JSON into the designer (via a lightweight import button or direct state injection) for visual inspection and tweaks.
   - Save approved layouts back to Supabase using the existing mutations so they can be applied to production reports.
5. **Deployment**
   - Apply the template to staging and production routes through the `useApplyLayoutTemplate` workflow, verifying runtime rendering in Bento view.

## Review Checklist
- **Grid sanity:** No component exceeds 12 columns or leaves unintended gaps; row spans match desired vertical emphasis.
- **Styling fidelity:** Backgrounds, borders, padding, and shadows remain within editor-controlled ranges.
- **Content fit:** Text blocks avoid overrunning the Bento renderer’s simple prose container; charts/tables include placeholder metadata only.
- **Template portability:** Loading, applying, duplicating, and editing components continue to behave via existing UI flows.

## Knowledge Sharing
- Maintain a shared prompt/version history document so updates to component defaults or styling rules cascade to the custom GPT promptly.
- Schedule periodic reviews to ingest new component types from the library when Supabase-driven entries are added to the catalog.
- Capture learnings from applied templates (conversion quality, manual edits) to refine preprocessing heuristics and prompt instructions.
