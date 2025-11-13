import { useState } from "react";
import { TestTube, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PromptTesterProps {
  promptId: string;
  promptVersion: string;
  scope: string;
}

export function PromptTester({ promptId, promptVersion, scope }: PromptTesterProps) {
  const [open, setOpen] = useState(false);
  const [testSubject, setTestSubject] = useState("");
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runTest = async () => {
    if (!testSubject.trim()) {
      toast.error("Please enter a test subject");
      return;
    }

    setIsLoading(true);
    setTestOutput(null);

    try {
      const { data, error } = await supabase.functions.invoke("test-prompt", {
        body: {
          prompt_id: promptId,
          test_subject: testSubject,
          report_type: scope === "global" ? "technology" : scope,
        },
      });

      if (error) throw error;

      if (data.output) {
        setTestOutput(data.output);
        toast.success("Test completed successfully");
      } else {
        throw new Error("No output received");
      }
    } catch (error: any) {
      console.error("Test error:", error);
      toast.error(`Test failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <TestTube className="h-4 w-4 mr-2" />
          Test Prompt
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Test Prompt: {promptVersion}</DialogTitle>
          <DialogDescription>
            Generate a sample report preview using this prompt (truncated to 500 tokens)
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Alert>
            <AlertDescription>
              This will generate a shortened preview (first 500 words) to test prompt output without consuming full report credits.
            </AlertDescription>
          </Alert>
          
          <div>
            <Label htmlFor="test-subject">Test Subject</Label>
            <Input
              id="test-subject"
              value={testSubject}
              onChange={(e: any) => setTestSubject(e.target.value)}
              placeholder={
                scope === "technology"
                  ? "e.g., AWS Lambda vs Azure Functions"
                  : scope === "vendor"
                  ? "e.g., Salesforce CRM"
                  : scope === "practice"
                  ? "e.g., DevOps Adoption"
                  : "e.g., Test Subject"
              }
              disabled={isLoading}
            />
          </div>

          <Button onClick={runTest} disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating Test Output...
              </>
            ) : (
              <>
                <TestTube className="h-4 w-4 mr-2" />
                Run Test
              </>
            )}
          </Button>

          {testOutput && (
            <div>
              <Label>Generated Output Preview:</Label>
              <ScrollArea className="h-96 border rounded-lg p-4 mt-2">
                <pre className="text-sm whitespace-pre-wrap">{testOutput}</pre>
              </ScrollArea>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
