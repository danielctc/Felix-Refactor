import { createClient } from "@supabase/supabase-js";

interface PerformanceMetric {
  functionName: string;
  operation: string;
  durationMs: number;
  requestId: string;
  userId?: string;
  metadata?: Record<string, any>;
}

interface PerformanceLog {
  function_name: string;
  request_id: string;
  user_id: string | null;
  total_duration_ms: number;
  stages: Record<string, any>;
  metadata: Record<string, any>;
  created_at?: string;
}

export class PerformanceTracker {
  private startTimes: Map<string, number> = new Map();
  private stages: Record<string, any> = {};
  private functionName: string;
  private requestId: string;
  private userId?: string;
  private overallStart: number;

  constructor(functionName: string, requestId: string, userId?: string) {
    this.functionName = functionName;
    this.requestId = requestId;
    this.userId = userId;
    this.overallStart = Date.now();
  }

  startStage(stageName: string) {
    this.startTimes.set(stageName, Date.now());
    console.log(`[${this.requestId}] ⏱️ Started: ${stageName}`);
  }

  endStage(stageName: string, metadata?: Record<string, any>) {
    const startTime = this.startTimes.get(stageName);
    if (!startTime) {
      console.warn(`[${this.requestId}] ⚠️ No start time found for stage: ${stageName}`);
      return;
    }

    const duration = Date.now() - startTime;
    this.stages[stageName] = {
      duration_ms: duration,
      timestamp: new Date().toISOString(),
      ...metadata,
    };
    this.startTimes.delete(stageName);
    
    console.log(`[${this.requestId}] ✅ Completed: ${stageName} (${duration}ms)`);
  }

  async finish(finalMetadata?: Record<string, any>) {
    const totalDuration = Date.now() - this.overallStart;
    
    console.log(`[${this.requestId}] 🏁 Total execution time: ${totalDuration}ms`);
    
    try {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const logEntry: PerformanceLog = {
        function_name: this.functionName,
        request_id: this.requestId,
        user_id: this.userId || null,
        total_duration_ms: totalDuration,
        stages: this.stages,
        metadata: {
          ...finalMetadata,
          timestamp: new Date().toISOString(),
        },
      };

      await supabase.from("performance_logs").insert(logEntry);
    } catch (error) {
      console.error(`[${this.requestId}] Failed to log performance:`, error);
    }
  }
}

export async function logPerformanceMetric(metric: PerformanceMetric) {
  try {
    console.log(
      `[${metric.requestId}] 📊 ${metric.operation}: ${metric.durationMs}ms`
    );
  } catch (error) {
    console.error("Failed to log performance metric:", error);
  }
}
