// Re-export components still in use
export { ReportTypeSelector } from "./ReportTypeSelector";
export { EntityCombobox } from "./components/EntityCombobox";
export * from "./templates";
export { 
  enhancePracticePrompt, 
  buildPracticeContext,
  type PracticeEnhancementConfig 
} from "./practicePromptEnhancer";
export { 
  buildAgileRolloutSystemPrompt, 
  buildAgileUserPrompt, 
  type AgileRolloutConfig 
} from "./agileRolloutPromptEnhancer";
export {
  extractPracticeConfig,
  extractAgileConfig,
  isAgileReport
} from "./practiceFieldExtractor";
