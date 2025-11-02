# Plan: Tailwind CSS Design Systems with Visual GUI Editors

## Objectives
- Catalogue the key Tailwind-centric visual editors (Shuffle, DevDojo Tails, Windframe, Versoly, Subframe, Reweb) and capture their differentiators.
- Establish evaluation criteria covering setup effort, visual tooling depth, Tailwind version support, licensing, and compatibility with CMS or AI-driven interfaces.
- Produce actionable integration guidance for combining exported code with a Next.js + Strapi stack and auxiliary tooling such as Crayon UI / Thesys.
- Validate the short-listed platforms against the current Vite + React 18 + Tailwind 3.4 stack to avoid recommending solutions that assume a Next.js runtime by default.

## Current Stack Baseline
- **Frontend runtime:** Vite-powered React 18 application (`vite_react_shadcn_ts`) with TypeScript and SWC tooling.
- **Styling system:** Tailwind CSS 3.4 with supporting plugins (`tailwindcss-animate`, `@tailwindcss/typography`) and Shadcn/Radix component primitives.
- **Adjacent integrations:** Supabase SDK, Crayon/Thesys GenUI packages, and existing Radix UI components already wired into the project.
- **Implication:** Any visual builder must either export framework-agnostic Tailwind markup or support direct React component import without enforcing Next.js-only filesystem conventions.

## Workstreams

### 1. Comparative Research
- Validate the feature set, Tailwind support level, and pricing/licensing for each platform.
- Summarize GUI capabilities (drag-and-drop, AI assists, theme editors, custom code access) and export targets (HTML, React/Next.js, Vue, etc.).
- Highlight any Tailwind v4 readiness notes and plugin dependencies (e.g., Shadcn, Radix, DaisyUI, Flowbite).

### 2. Integration Playbooks
- Document platform-specific export workflows (where code/config lives, how to retrieve Tailwind settings, special JS interactivity).
- For each builder, outline the steps required to embed exported artifacts into a Next.js or Vite repository, including Tailwind configuration alignment and dependency installs.
- Add guidance for replacing static placeholders with dynamic data from Strapi (getStaticProps/getServerSideProps usage, mapping CMS collections to components).
- Capture a translation checklist for adapting any Next.js-first exports (e.g., Subframe, Reweb) into the Vite + React Router conventions used by the core application.

### 3. Theming & Consistency Strategy
- Define how to synchronize Tailwind tokens (colors, typography, spacing) between the builder and the application codebase.
- Describe processes for integrating external component libraries (Shadcn UI, Flowbite, DaisyUI) when they appear in exported code or GUI-generated theme presets.
- Recommend patterns for styling rich text and markdown content coming from CMS sources so that it inherits the design system’s look (e.g., Tailwind typography plugin, prose classes).

### 4. Generative UI & AI Toolkit Alignment
- Provide examples of embedding Crayon UI/Thesys components within layouts produced by the visual builders, ensuring Tailwind classes are preserved.
- Clarify how to share Tailwind themes between static exports and AI-driven UI sections, including animation/plugin setup requirements.
- Note any interoperability considerations (state management, context providers) when merging generated components with exported layouts.

### 5. Quality Assurance & Maintenance
- Recommend refactoring routines for exported markup (componentization, deduplicating utilities, accessibility verification, responsive testing).
- Flag ongoing maintenance tasks: tracking Tailwind updates, monitoring tool roadmap changes, validating license compliance, and regression testing after CMS content changes.

## Deliverables
- A comparison table capturing the evaluated dimensions across all tools.
- Written integration guides with code snippets and Tailwind configuration samples.
- Checklist for CMS wiring, theming synchronization, and AI component embedding.
- Migration guide covering the adaptation of Next.js-oriented exports to the Vite + React stack when premium tools are trialed.
- Maintenance playbook covering testing, accessibility checks, and upgrade considerations.

## Platform Recommendation
- Prioritize **DaisyUI Theme Editor** for day-to-day theme management. It layers cleanly on top of the existing Tailwind 3.4 setup, lets designers adjust brand palettes, fonts, and radii visually, and produces configuration snippets that slot directly into `tailwind.config.ts` alongside our Shadcn component tokens.
- Pair DaisyUI with **Tailwind Play** during discovery spikes when the team needs a zero-install playground to prototype utility classes, responsive states, or Tailwind v4 migration work without touching the production repo.
- Adopt **Flowbite Theming Tool** selectively when we introduce Flowbite components for data-heavy UI—its guided CSS variable editor ensures parity between Flowbite widgets and our base Tailwind theme while remaining compatible with Vite builds.
- Relegate **Subframe** to an optional exploratory track only if budgets allow and the feature gap justifies translating its Next.js-oriented exports into Vite-friendly components. Otherwise, focus on the lighter-weight, free tooling that aligns with both cost constraints and the current runtime.
- Keep **Reweb** on watch for Shadcn-heavy AI layouts; it already matches our Radix/Shadcn stack, but exports should be vetted for Vite compatibility (e.g., replacing Next.js-specific imports) before formal adoption.

## Cost & Stack Compatibility Notes
- **Budget guardrails:** DaisyUI Theme Editor, Tailwind Play, and Flowbite theming workflows are free-to-use, covering the majority of theming needs without licensing spend. Subframe requires at least a $29+/user/month subscription for unlimited exports, so we should only trial it if a funded initiative explicitly needs its auto-layout collaboration features.
- **Vite alignment:** The preferred tools output either Tailwind config JSON or plain React/HTML snippets, meaning no reliance on Next.js file-based routing or server components. If Subframe/Reweb exports are evaluated, add a translation checklist to convert `next/link`, `next/image`, and routing conventions to React Router equivalents before merging.
- **Plugin footprint:** DaisyUI and Flowbite introduce Tailwind plugins; ensure these remain optional dependencies by encapsulating them behind feature flags or isolated entry points so that existing Shadcn/Radix surfaces remain unaffected when the plugins are disabled.

## Deployment Strategy
- Stand up a dedicated Vite-based preview app (or reuse an existing storybook-style playground) that mirrors the production deployment target and serves as the integration sandbox for DaisyUI/Tailwind Play theme outputs and any exploratory Subframe/Reweb imports.
- Automate Tailwind configuration synchronization by versioning the shared `tailwind.config.ts` and distributing it to both exploratory builder projects and the core Vite repo through CI artifacts.
- Establish a deployment pipeline that validates exported components via Playwright smoke tests and Lighthouse performance checks before promoting builds to staging.
- Document environment-specific requirements (e.g., Strapi base URLs, Crayon API keys) in `.env.example`, and ensure deployment secrets are provisioned in the target hosting platform.

## Timeline & Dependencies
- **Week 1:** Complete comparative research and initial export walkthroughs for each platform.
- **Week 2:** Draft integration guides and theming strategy; prototype CMS wiring with Strapi sample content.
- **Week 3:** Document AI/Crayon integration patterns, finalize QA checklist, and review licensing implications with stakeholders.

Dependencies include access to paid features where necessary (Shuffle, Windframe, Subframe Pro), credentials for Strapi/Crayon environments, and alignment with the engineering team on Tailwind version upgrades.

## Risks & Mitigations
- **Tailwind Version Drift:** Mitigate by establishing a shared tailwind.config.ts source of truth and automated tests that fail on missing class generation.
- **Export Code Quality Variance:** Mitigate via linting/prettier pipelines and manual refactoring standards for imported layouts.
- **Licensing/Access Changes:** Track vendor communications and maintain backup open-source alternatives (e.g., Versoly UI kit, Chai Builder) to reduce lock-in.
- **AI Tooling Complexity:** Provide clear documentation on required providers, API keys, and fallbacks when AI services are unavailable.

## Success Criteria
- Ability for designers to iterate visually while developers consume clean Tailwind/React exports with minimal rework.
- Seamless content updates from Strapi displayed through the exported components without breaking styling.
- Consistent user experience across static, CMS-driven, and AI-generated sections, validated through responsive and accessibility testing.
