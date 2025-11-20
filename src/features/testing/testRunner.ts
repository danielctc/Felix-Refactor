import { supabase } from "@/integrations/supabase/client";
import { TestRun, TestSummary } from "./types";
import { generateTestData, generateWizardSpecificData } from "./testDataGenerator";
import { validateReport, waitForReportCompletion } from "./reportValidator";

/**
 * Main test runner that orchestrates wizard testing
 */
export class TestRunner {
  private testRuns: Map<string, TestRun> = new Map();
  private onProgress?: (testRun: TestRun) => void;

  constructor(onProgress?: (testRun: TestRun) => void) {
    this.onProgress = onProgress;
  }

  /**
   * Run tests for all active wizards
   */
  async runAllTests(): Promise<TestSummary> {
    const startTime = new Date();
    
    // Fetch all active wizards
    const { data: wizards, error } = await supabase
      .from('custom_wizards')
      .select('id, slug, name, form_schema, is_active')
      .eq('is_active', true)
      .order('name');

    if (error || !wizards) {
      throw new Error(`Failed to fetch wizards: ${error?.message}`);
    }

    // Initialize test runs
    wizards.forEach(wizard => {
      const testRun: TestRun = {
        id: crypto.randomUUID(),
        wizardId: wizard.id,
        wizardSlug: wizard.slug,
        wizardName: wizard.name,
        status: 'pending',
        errors: [],
        logs: [],
      };
      this.testRuns.set(wizard.id, testRun);
    });

    // Run tests sequentially (to avoid overwhelming the system)
    for (const wizard of wizards) {
      await this.runSingleTest(wizard.slug);
    }

    // Calculate summary
    const testRunsArray = Array.from(this.testRuns.values());
    const endTime = new Date();
    
    const summary: TestSummary = {
      totalTests: testRunsArray.length,
      passed: testRunsArray.filter(t => t.status === 'passed').length,
      failed: testRunsArray.filter(t => t.status === 'failed').length,
      skipped: testRunsArray.filter(t => t.status === 'skipped').length,
      totalDurationMs: testRunsArray.reduce((sum, t) => sum + (t.durationMs || 0), 0),
      startTime,
      endTime,
    };

    return summary;
  }

  /**
   * Run test for a single wizard
   */
  async runSingleTest(wizardSlug: string): Promise<TestRun> {
    const startTime = Date.now();
    
    // Find test run
    const testRun = Array.from(this.testRuns.values()).find(
      t => t.wizardSlug === wizardSlug
    );

    if (!testRun) {
      throw new Error(`Test run not found for wizard: ${wizardSlug}`);
    }

    this.updateTestRun(testRun.wizardId, { 
      status: 'running',
      startTime: new Date(),
      logs: ['Starting test...'],
    });

    try {
      // Fetch wizard details
      this.addLog(testRun.wizardId, 'Fetching wizard configuration...');
      
      const { data: wizard, error: wizardError } = await supabase
        .from('custom_wizards')
        .select('*')
        .eq('slug', wizardSlug)
        .single();

      if (wizardError || !wizard) {
        throw new Error(`Failed to fetch wizard: ${wizardError?.message}`);
      }

      // Generate test data
      this.addLog(testRun.wizardId, 'Generating test data...');
      const testData = {
        ...generateTestData(wizard.form_schema, wizard.name),
        ...generateWizardSpecificData(wizardSlug),
      };

      this.updateTestRun(testRun.wizardId, { testData });

      // Create report via edge function
      this.addLog(testRun.wizardId, 'Submitting report generation request...');
      
      const reportSlug = `test-${wizardSlug}-${Date.now()}`;
      
      const { data: generateData, error: generateError } = await supabase.functions.invoke(
        'generate-report',
        {
          body: {
            slug: reportSlug,
            wizardId: wizard.id,
            formData: testData,
            reportType: wizard.wizard_type || 'custom',
          },
        }
      );

      if (generateError) {
        throw new Error(`Report generation failed: ${generateError.message}`);
      }

      this.updateTestRun(testRun.wizardId, { 
        reportSlug,
        reportId: generateData?.reportId,
      });

      // Wait for completion
      this.addLog(testRun.wizardId, 'Waiting for report generation...');
      
      const completion = await waitForReportCompletion(reportSlug);
      
      if (!completion.completed) {
        throw new Error(`Report generation ${completion.status}: ${completion.error || 'Unknown error'}`);
      }

      // Validate report
      this.addLog(testRun.wizardId, 'Validating report...');
      
      const validationResult = await validateReport(reportSlug);
      
      this.updateTestRun(testRun.wizardId, { validationResult });

      if (!validationResult.valid) {
        throw new Error(`Validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Test passed
      const durationMs = Date.now() - startTime;
      this.updateTestRun(testRun.wizardId, {
        status: 'passed',
        endTime: new Date(),
        durationMs,
      });
      
      this.addLog(testRun.wizardId, `✅ Test passed in ${durationMs}ms`);

    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.updateTestRun(testRun.wizardId, {
        status: 'failed',
        endTime: new Date(),
        durationMs,
        errors: [errorMessage],
      });
      
      this.addLog(testRun.wizardId, `❌ Test failed: ${errorMessage}`);
    }

    return this.testRuns.get(testRun.wizardId)!;
  }

  /**
   * Get all test runs
   */
  getTestRuns(): TestRun[] {
    return Array.from(this.testRuns.values());
  }

  /**
   * Get specific test run
   */
  getTestRun(wizardId: string): TestRun | undefined {
    return this.testRuns.get(wizardId);
  }

  /**
   * Update test run
   */
  private updateTestRun(wizardId: string, updates: Partial<TestRun>) {
    const testRun = this.testRuns.get(wizardId);
    if (testRun) {
      Object.assign(testRun, updates);
      this.testRuns.set(wizardId, testRun);
      this.onProgress?.(testRun);
    }
  }

  /**
   * Add log entry
   */
  private addLog(wizardId: string, message: string) {
    const testRun = this.testRuns.get(wizardId);
    if (testRun) {
      testRun.logs.push(`[${new Date().toISOString()}] ${message}`);
      this.onProgress?.(testRun);
    }
  }
}
