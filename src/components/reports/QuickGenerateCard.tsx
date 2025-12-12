import { useState } from "react";
import { Zap, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useQuickGenerate } from "@/hooks/useQuickGenerate";
import { cn } from "@/lib/utils";

const REPORT_TYPES = [
  { value: "technology", label: "Technology Analysis" },
  { value: "vendor", label: "Vendor Assessment" },
  { value: "comparison", label: "Comparison Report" },
  { value: "practice", label: "Practice Assessment" },
];

export function QuickGenerateCard() {
  const [subject, setSubject] = useState("");
  const [reportType, setReportType] = useState("technology");
  const { quickGenerate, isGenerating, progress, stage } = useQuickGenerate();

  const handleGenerate = async () => {
    await quickGenerate({
      subject,
      reportType
    });
  };

  return (
    <Card className={cn(
      "relative overflow-hidden border-2 transition-all",
      "border-primary/30 bg-gradient-to-br from-primary/5 via-background to-accent/5",
      "hover:border-primary/50 hover:shadow-lg"
    )}>
      {/* Animated background glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-accent/10 opacity-50" />
      
      <CardHeader className="relative z-10">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Zap className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="flex items-center gap-2">
              Quick Generate
              <Sparkles className="h-4 w-4 text-amber-500" />
            </CardTitle>
            <CardDescription>
              One-shot AI report generation - fast &amp; reliable
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="relative z-10 space-y-4">
        {isGenerating ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm font-medium">{stage || "Generating..."}</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              This usually takes 30-60 seconds. Your report will appear automatically.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="e.g., Kubernetes adoption in enterprise"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-background/50"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="reportType">Report Type</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger id="reportType" className="bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={handleGenerate} 
              disabled={!subject.trim()}
              className="w-full"
            >
              <Zap className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
            
            <p className="text-xs text-muted-foreground text-center">
              Uses AI to generate a complete report in one request
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
