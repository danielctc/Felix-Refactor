export interface TestRun {
  id: string;
  wizardId: string;
  wizardSlug: string;
  wizardName: string;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  startTime?: Date;
  endTime?: Date;
  reportId?: string;
  reportSlug?: string;
  reportUrl?: string;
  errors: string[];
  logs: string[];
  durationMs?: number;
  validationResult?: ValidationResult;
  testData?: Record<string, any>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  checklist: {
    hasContent: boolean;
    hasTitle: boolean;
    hasValidStructure: boolean;
    generatedSuccessfully: boolean;
  };
  metadata?: {
    sectionCount?: number;
    wordCount?: number;
    hasCharts?: boolean;
  };
}

export interface TestSummary {
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  totalDurationMs: number;
  startTime: Date;
  endTime?: Date;
}
