# Plan: Tailwind CSS Design Systems with Visual GUI Editors

## Objectives
- Catalogue the key Tailwind-centric visual editors (Shuffle, DevDojo Tails, Windframe, Versoly, Subframe, Reweb) and capture their differentiators.
- Establish evaluation criteria covering setup effort, visual tooling depth, Tailwind version support, licensing, and compatibility with CMS or AI-driven interfaces.
- Produce actionable integration guidance for combining exported code with a Next.js + Strapi stack and auxiliary tooling such as Crayon UI / Thesys.

## Workstreams

### 1. Comparative Research
- Validate the feature set, Tailwind support level, and pricing/licensing for each platform.
- Summarize GUI capabilities (drag-and-drop, AI assists, theme editors, custom code access) and export targets (HTML, React/Next.js, Vue, etc.).
- Highlight any Tailwind v4 readiness notes and plugin dependencies (e.g., Shadcn, Radix, DaisyUI, Flowbite).

### 2. Integration Playbooks
- Document platform-specific export workflows (where code/config lives, how to retrieve Tailwind settings, special JS interactivity).
- For each builder, outline the steps required to embed exported artifacts into a Next.js repository, including Tailwind configuration alignment and dependency installs.
- Add guidance for replacing static placeholders with dynamic data from Strapi (getStaticProps/getServerSideProps usage, mapping CMS collections to components).

### 3. Theming & Consistency Strategy
- Define how to synchronize Tailwind tokens (colors, typography, spacing) between the builder and the application codebase.
- Describe processes for integrating external component libraries (Shadcn UI, Flowbite, DaisyUI) when they appear in exported code.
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
- Maintenance playbook covering testing, accessibility checks, and upgrade considerations.

## Platform Recommendation
- Prioritize **Subframe** as the primary platform for deeper evaluation and pilot rollout because it exports production-grade Next.js + Tailwind code, supports custom React components, and aligns with developer-centric workflows.
- Use **Reweb** as a secondary option when teams need Shadcn/Radix-driven components or AI-assisted scaffolding, ensuring exports still conform to the shared Tailwind theme.
- Keep Versoly UI kit in reserve for marketing pages that demand rapid assembly but lighter engineering oversight, while maintaining theme parity with the Subframe baseline.

## Deployment Strategy
- Stand up a dedicated Next.js reference app that mirrors the production deployment target (Vercel or Supabase Edge) and serves as the integration sandbox for Subframe exports.
- Automate Tailwind configuration synchronization by versioning the shared `tailwind.config.ts` and distributing it to both Subframe projects and the Next.js repo through CI artifacts.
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
