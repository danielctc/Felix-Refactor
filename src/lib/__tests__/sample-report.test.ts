import { describe, it, expect, beforeEach, afterEach } from "vitest";

import { generateSampleReport, DEFAULT_CONTROL_FRAME } from "../../../supabase/functions/_shared/sample-report";
import { redactObject } from "../../../supabase/functions/_shared/redaction";

describe("generateSampleReport", () => {
  beforeEach(() => {
    process.env.ENRICHMENT_SERVICE_TOKEN = "test-secret-token-123456789";
  });

  afterEach(() => {
    delete process.env.ENRICHMENT_SERVICE_TOKEN;
  });

  it("produces a structured sample run and redacts sensitive values", () => {
    const prompt = {
      id: "prompt-123",
      content: "You are the active prompt for the comparison control frame. Provide balanced insights and recommended actions.",
      version: "2.0",
      scope: "global",
      type: "comparison",
      sha256: "abc123",
    };

    const baseDate = new Date("2024-01-01T00:00:00.000Z");

    const sample = generateSampleReport({ prompt, controlFrame: DEFAULT_CONTROL_FRAME, now: baseDate, runId: "run-123" });

    expect(sample.prompt.id).toBe("prompt-123");
    expect(sample.prompt.preview.length).toBeGreaterThan(10);
    expect(sample.control_frame.id).toBe(DEFAULT_CONTROL_FRAME.id);
    expect(sample.run.run_id).toBe("run-123");
    expect(sample.run.sections).toHaveLength(3);
    expect(sample.run.tool_logs).not.toHaveLength(0);

    const rawLog = sample.run.tool_logs[0];
    expect(rawLog.raw_output).toContain("Authorization");
    expect(rawLog.raw_output).toContain("test-secret-token-123456789");

    const sanitized = redactObject(sample);
    sanitized.run.tool_logs.forEach((log) => {
      expect(log.raw_output).not.toContain("test-secret-token-123456789");
      expect(log.raw_output).toContain("[REDACTED]");
    });
  });
});
