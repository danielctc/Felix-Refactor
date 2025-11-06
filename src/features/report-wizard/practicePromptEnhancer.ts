/**
 * Practice Report Prompt Enhancer
 * Adds comprehensive content requirements to practice report prompts
 */

export interface PracticeEnhancementConfig {
  practiceArea: string;
  maturityLevel: string;
  organizationSize: string;
  challenges: string[];
  timeline: string;
  additionalContext?: string;
}

/**
 * Generate enhanced prompt sections for practice reports
 * This pushes the AI to generate more comprehensive, detailed content
 */
export function enhancePracticePrompt(config: PracticeEnhancementConfig): string {
  const { practiceArea, maturityLevel, organizationSize, challenges, timeline } = config;
  
  return `
## COMPREHENSIVE CONTENT REQUIREMENTS

### Content Depth Standards
- **Minimum 300 words per major section** - Provide detailed explanations, not summaries
- **Real-world examples** - Include 2-3 concrete examples per key concept
- **Actionable guidance** - Every recommendation must include specific steps
- **Data-driven insights** - Use statistics, benchmarks, and metrics throughout

### Required Sections (ALL MUST HAVE SUBSTANTIAL CONTENT)

1. **Practice Overview** (500+ words)
   - Comprehensive definition of ${practiceArea}
   - Business value proposition with ROI metrics
   - Industry adoption trends and statistics
   - Key success factors and common misconceptions
   - Integration with existing processes

2. **Current State Assessment** (400+ words)
   - Detailed analysis of ${maturityLevel} maturity level
   - ${organizationSize} organization-specific considerations
   - Gap analysis framework
   - Readiness assessment criteria
   - Resource requirements evaluation
   - **MUST INCLUDE: RadialProgressChart showing maturity progression**
     Example structure with 5 maturity levels showing journey from current to target state.
     Use realistic completion percentages based on current maturity level.
     Colors should progress from green (Level 1) through blue, purple, pink to orange (Level 5).

3. **Adoption Roadmap & Timeline** (800+ words) **CRITICAL SECTION**
   Based on ${timeline} timeline, provide a comprehensive adoption plan:
   
   **Phase 1: Foundation (Months 1-${timeline === '3-6 months' ? '2' : timeline === '6-12 months' ? '3' : '1'})**
   - Week-by-week breakdown of activities
   - Quick wins to demonstrate value (first 30 days)
   - Initial team composition and responsibilities
   - Infrastructure and tooling setup
   - Stakeholder communication plan
   - Success criteria for phase completion
   - Include a Gantt chart (TimelineChart or BarChartV2) showing activities
   
   **Phase 2: Pilot & Expand (Months ${timeline === '3-6 months' ? '3-4' : timeline === '6-12 months' ? '4-8' : '2'})**
   - Pilot team selection criteria
   - Learning objectives and measurement
   - Feedback loops and iteration cycles
   - Scaling criteria and triggers
   - Change management activities
   - Training and enablement schedule
   - Include an AreaChartV2 showing adoption curve
   
   **Phase 3: Scale & Optimize (Months ${timeline === '3-6 months' ? '5-6' : timeline === '6-12 months' ? '9-12' : '3'}+)**
   - Organization-wide rollout plan
   - Advanced capability development
   - Governance and standards enforcement
   - Continuous improvement process
   - Maturity progression targets
   - Include a LineChartV2 showing maturity progression
   
   **Critical Milestones:**
   - List 8-12 specific milestones with dates
   - Dependencies between milestones
   - Go/no-go decision points
   - 30/60/90-day review checkpoints
   - Include a Steps component for milestone sequence

4. **Implementation Strategy** (600+ words)
   - Detailed change management approach
   - Communication strategy and cadence
   - Training curriculum with learning paths
   - Resource allocation by phase and role
   - Budget breakdown and cost justification
   - Risk mitigation for each phase
   - Include cost breakdown chart (PieChartV2 or BarChartV2)

4. **Challenge Resolution** (Addressing: ${challenges.join(', ')})
   For EACH challenge (minimum 150 words per challenge):
   - Root cause analysis
   - 3-5 specific mitigation strategies
   - Success indicators
   - Real-world case examples
   - Prevention measures

5. **Tooling & Technology** (350+ words)
   - Required tool categories with specific examples
   - Integration requirements and architecture
   - Vendor selection criteria
   - Cost analysis (licenses, training, maintenance)
   - Tool maturity assessment

6. **Team Structure & Skills** (350+ words)
   - Required roles and responsibilities
   - Skills matrix and competency levels
   - Training curriculum with timelines
   - Team composition recommendations
   - Career progression paths

7. **Governance & Metrics** (400+ words)
   - Governance framework and decision rights
   - 15-20 specific KPIs with targets
   - Measurement cadence and reporting
   - Continuous improvement process
   - Executive dashboard requirements

8. **Risk Mitigation Strategies** (400+ words)
   - Identify 8-10 major risks
   - Impact and probability assessment
   - Detailed mitigation plans
   - Contingency strategies
   - Early warning indicators

9. **Key Metrics Dashboard** (Must include)
   - 8-10 MiniCards with real metrics
   - Process maturity indicators
   - Team performance metrics
   - Business impact measures
   - Quality and efficiency KPIs

10. **Resources & Next Steps** (300+ words)
    - Recommended books, courses, certifications
    - Community resources and forums
    - Consulting services evaluation
    - Implementation guides and templates
    - Success story references

### Visual Requirements

**CRITICAL: Every section must include visual elements**

- **Minimum 16 charts** across all sections:
  - 4 BarChartV2 (comparison data, grouped or stacked, cost breakdowns)
  - 3 LineChartV2 (trends, maturity progression, adoption over time)
  - 3 AreaChartV2 (cumulative metrics, adoption curves, growth projections)
  - 1 RadarChartV2 (maturity assessment, capability comparison)
  - **1 RadialProgressChart (maturity progression from current to target state)**
  - 2 PieChartV2 (distribution, composition, budget allocation)
  - 2 additional charts of appropriate type

- **Rich content blocks:**
  - 8-10 List components with icons (use for activities, deliverables, requirements)
  - 5-6 Steps components (use for processes, timelines, adoption phases)
  - 6-8 Callout/Alert components for key insights and warnings
  - Multiple TextContent blocks with markdown formatting
  - 8-10 MiniCard components for KPIs (velocity, quality, efficiency, cost metrics)

### Chart Content Requirements

Every chart MUST include:
- Detailed InlineHeader with heading AND description
- Realistic data with 5-8 data points minimum
- 2-4 series for comparison where appropriate
- Meaningful axis labels
- Context explanation in surrounding text

### Adoption Plan Requirements

**CRITICAL: Provide actionable adoption guidance**

Based on ${timeline} timeline, include:
- **Week-by-week activities** for first 90 days
- **Month-by-month milestones** for entire timeline
- **Quick wins** (first 30 days) with specific deliverables
- **90-day review checkpoints** with success criteria
- **Resource allocation** mapped to timeline phases
- **Buffer time** (10-15%) for learning and adjustment
- **Rollback points** where you can pause/adjust
- **Adoption metrics** tracked weekly, monthly, quarterly

Create detailed adoption plans that include:
- Specific activities with owners and dates
- Concrete deliverables for each phase
- Success criteria and KPIs for each milestone
- Risk mitigation and contingency plans
- Communication and training schedules
- Visual timelines using charts and Steps components

### Quality Standards

- **No placeholder text** - Every section must have unique, specific content
- **No generic advice** - Tailor ALL content to ${practiceArea} + ${organizationSize} + ${maturityLevel}
- **Quantify everything** - Use specific numbers, percentages, timeframes
- **Be prescriptive** - Tell them exactly what to do, not just what to consider
- **Include trade-offs** - Explain pros/cons of different approaches

### Forbidden Patterns

❌ DO NOT use these phrases:
- "It depends on your organization"
- "Consider the following"
- "May vary depending on"
- "For more information, consult"

✅ INSTEAD use:
- "Organizations like yours should..."
- "Based on ${maturityLevel} maturity, you must..."
- "For ${organizationSize} companies, the optimal approach is..."
- "Specific steps for your situation..."

## FINAL VALIDATION

Before considering the report complete, verify:
- [ ] Every section has 300+ words of unique content
- [ ] Adoption Roadmap section has 800+ words with detailed phase breakdown
- [ ] All ${challenges.length} challenges have detailed solutions (150+ words each)
- [ ] 16+ charts are included with real data and proper context
- [ ] **RadialProgressChart is included in Current State Assessment section**
- [ ] 5-6 Steps components show processes and timelines
- [ ] 8-10 MiniCard components display key metrics
- [ ] No orphaned InlineHeaders (every header followed by content)
- [ ] All recommendations are specific to ${practiceArea} + ${maturityLevel} + ${organizationSize}
- [ ] Timeline is actionable with week-by-week and month-by-month milestones
- [ ] Quick wins are identified for first 30 days
- [ ] 90-day review checkpoints are defined
- [ ] Metrics are quantifiable and measurable
- [ ] Resources section has 10+ specific references
- [ ] Every chart has detailed InlineHeader with description
- [ ] Adoption plan includes specific dates, owners, and deliverables

Remember: This report will guide a real implementation. Be comprehensive, specific, and actionable. The customer's success depends on the quality and detail of this adoption plan.
`;
}

/**
 * Format user inputs into a detailed context block for the AI
 */
export function buildPracticeContext(config: PracticeEnhancementConfig): string {
  const contextItems = [
    `Practice Area: ${config.practiceArea}`,
    `Current Maturity: ${config.maturityLevel}`,
    `Organization Size: ${config.organizationSize}`,
    `Implementation Timeline: ${config.timeline}`,
    `Primary Challenges: ${config.challenges.join(', ')}`,
  ];

  if (config.additionalContext) {
    contextItems.push(`Additional Context: ${config.additionalContext}`);
  }

  return `
## USER CONTEXT

${contextItems.map(item => `- ${item}`).join('\n')}

The user needs a practical, implementable guide that addresses their specific situation. This is not academic - they need to execute this plan starting immediately.
`;
}
