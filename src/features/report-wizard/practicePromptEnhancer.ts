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

3. **Implementation Strategy** (600+ words)
   - **Phase 1: Foundation** (detailed activities, timeline, deliverables)
   - **Phase 2: Pilot & Learning** (team selection, success metrics, feedback loops)
   - **Phase 3: Scale & Optimize** (rollout plan, change management, governance)
   - Critical path activities with dependencies
   - Resource allocation by phase
   - Risk mitigation for each phase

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

- **Minimum 12 charts** across all sections:
  - 3 BarChartV2 (comparison data, grouped or stacked)
  - 2 LineChartV2 (trends, progression over time)
  - 2 AreaChartV2 (cumulative metrics, adoption curves)
  - 1 RadarChartV2 (maturity assessment, capability comparison)
  - 2 PieChartV2 (distribution, composition)
  - 2 additional charts of appropriate type

- **Rich content blocks:**
  - 5-8 List components with icons
  - 3-4 Steps components for processes
  - 4-6 Callout/Alert components for key insights
  - Multiple TextContent blocks with markdown formatting

### Chart Content Requirements

Every chart MUST include:
- Detailed InlineHeader with heading AND description
- Realistic data with 5-8 data points minimum
- 2-4 series for comparison where appropriate
- Meaningful axis labels
- Context explanation in surrounding text

### Timeline Alignment

Based on ${timeline} timeline:
- Provide month-by-month milestones
- Identify quick wins (first 30 days)
- Define 90-day review checkpoints
- Map resource needs to timeline
- Include buffer time for learning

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
- [ ] All ${challenges.length} challenges have detailed solutions
- [ ] 12+ charts are included with real data
- [ ] No orphaned InlineHeaders (every header followed by content)
- [ ] All recommendations are specific to ${practiceArea}
- [ ] Timeline is actionable with clear milestones
- [ ] Metrics are quantifiable and measurable
- [ ] Resources section has 10+ specific references

Remember: This report will guide a real implementation. Be comprehensive, specific, and actionable.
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
