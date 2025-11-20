import { supabase } from "@/integrations/supabase/client";
import { TestRun, TestSummary } from "./types";
import { generateTestData, generateWizardSpecificData } from "./testDataGenerator";
import { validateReport, waitForReportCompletion } from "./reportValidator";
import { publishDesign } from "@/lib/thesys/publish";

export class TestRunner {
  private testRuns: Map<string, TestRun> = new Map();
  private onProgress?: (runs: TestRun[]) => void;

  constructor(onProgress?: (runs: TestRun[]) => void) {
    this.onProgress = onProgress;
  }

  async runAllTests(): Promise<TestSummary> {
    const startTime = new Date();
    this.testRuns.clear();

    const { data: wizards, error } = await supabase
      .from('custom_wizards')
      .select('id, slug, name, form_schema, is_active')
      .eq('is_active', true)
      .eq('is_published', true);

    if (error || !wizards) {
      throw new Error(`Failed to fetch wizards: ${error?.message}`);
    }

    wizards.forEach((wizard) => {
      const testRun: TestRun = {
        id: wizard.id,
        wizardId: wizard.id,
        wizardSlug: wizard.slug,
        wizardName: wizard.name,
        status: 'pending',
        errors: [],
        logs: [],
      };
      this.testRuns.set(wizard.id, testRun);
    });

    this.notifyProgress();

    const results: TestRun[] = [];
    for (const wizard of wizards) {
      try {
        const result = await this.runSingleTest(wizard.slug);
        results.push(result);
      } catch (error) {
        console.error(`Test failed for ${wizard.slug}:`, error);
        const testRun = this.testRuns.get(wizard.id);
        if (testRun) {
          testRun.status = 'failed';
          testRun.errors.push(error instanceof Error ? error.message : 'Unknown error');
          testRun.endTime = new Date();
          testRun.durationMs = testRun.startTime 
            ? testRun.endTime.getTime() - testRun.startTime.getTime() 
            : 0;
          results.push(testRun);
        }
      }
      this.notifyProgress();
    }

    const endTime = new Date();
    const summary: TestSummary = {
      totalTests: results.length,
      passed: results.filter((r) => r.status === 'passed').length,
      failed: results.filter((r) => r.status === 'failed').length,
      skipped: results.filter((r) => r.status === 'skipped').length,
      totalDurationMs: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };

    return summary;
  }

  async runSingleTest(wizardSlug: string): Promise<TestRun> {
    const testRun = Array.from(this.testRuns.values()).find(
      (tr) => tr.wizardSlug === wizardSlug
    );

    if (!testRun) {
      throw new Error(`Test run not found for wizard: ${wizardSlug}`);
    }

    testRun.status = 'running';
    testRun.startTime = new Date();
    this.addLog(testRun.wizardId, `Starting test for ${wizardSlug}`);
    this.notifyProgress();

    try {
      const { data: wizard, error: wizardError } = await supabase
        .from('custom_wizards')
        .select('*')
        .eq('slug', wizardSlug)
        .single();

      if (wizardError || !wizard) {
        throw new Error(`Failed to fetch wizard: ${wizardError?.message}`);
      }

      this.addLog(testRun.wizardId, 'Wizard data fetched');

      const baseTestData = generateTestData(wizard.form_schema, wizard.name);
      const specificData = generateWizardSpecificData(wizardSlug);
      const testData = { ...baseTestData, ...specificData };
      
      testRun.testData = testData;
      this.addLog(testRun.wizardId, 'Test data generated');
      this.notifyProgress();

      this.addLog(testRun.wizardId, 'Constructing report request...');
      
      const reportSlug = `test-${wizardSlug}-${Date.now()}`;
      
      this.addLog(testRun.wizardId, 'Calling publishDesign...');
      
      const result = await publishDesign({
        slug: reportSlug,
        subject: wizard.name,
        reportType: wizard.wizard_type || 'practice',
        systemPromptOverride: wizard.system_prompt || undefined,
        isConfidential: false,
        meta: {
          wizard_id: wizard.id,
          wizard_slug: wizardSlug,
          is_test: true,
          test_data: testData,
        },
        context: [{
          id: `test-context-${Date.now()}`,
          title: "Test Data",
          source_url: "internal://test-bot",
          captured_at: new Date().toISOString(),
          excerpt: JSON.stringify(testData, null, 2),
          tags: ["test", "automated", wizardSlug],
          metadata: {
            is_test_data: true,
            wizard_slug: wizardSlug,
          }
        }],
      });

      this.addLog(testRun.wizardId, `Report generation initiated: ${reportSlug}`);
      testRun.reportSlug = reportSlug;
      testRun.reportUrl = `/reports/${reportSlug}`;
      this.notifyProgress();

      this.addLog(testRun.wizardId, 'Waiting for report to complete...');
      const completionResult = await waitForReportCompletion(reportSlug, 300000);

      if (!completionResult.completed) {
        throw new Error(
          completionResult.error || `Report generation timeout or failed with status: ${completionResult.status}`
        );
      }

      this.addLog(testRun.wizardId, 'Report generation completed');

      this.addLog(testRun.wizardId, 'Validating report structure...');
      const validationResult = await validateReport(reportSlug);
      testRun.validationResult = validationResult;

      if (!validationResult.valid) {
        testRun.status = 'failed';
        testRun.errors.push(...validationResult.errors);
        this.addLog(testRun.wizardId, `Validation failed: ${validationResult.errors.join(', ')}`);
      } else {
        testRun.status = 'passed';
        this.addLog(testRun.wizardId, 'All validations passed');
      }

      testRun.endTime = new Date();
      testRun.durationMs = testRun.endTime.getTime() - testRun.startTime.getTime();

      return testRun;
    } catch (error) {
      testRun.status = 'failed';
      testRun.errors.push(error instanceof Error ? error.message : 'Unknown error');
      testRun.endTime = new Date();
      testRun.durationMs = testRun.startTime
        ? testRun.endTime.getTime() - testRun.startTime.getTime()
        : 0;
      
      this.addLog(testRun.wizardId, `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      return testRun;
    }
  }


  getTestRuns(): TestRun[] {
    return Array.from(this.testRuns.values());
  }

  getTestRun(wizardId: string): TestRun | undefined {
    return this.testRuns.get(wizardId);
  }

  private updateTestRun(wizardId: string, updates: Partial<TestRun>) {
    const testRun = this.testRuns.get(wizardId);
    if (testRun) {
      Object.assign(testRun, updates);
      this.notifyProgress();
    }
  }

  private addLog(wizardId: string, message: string) {
    const testRun = this.testRuns.get(wizardId);
    if (testRun) {
      testRun.logs.push(`[${new Date().toISOString()}] ${message}`);
      this.notifyProgress();
    }
  }

  private notifyProgress() {
    if (this.onProgress) {
      this.onProgress(this.getTestRuns());
    }
  }
}
