import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Cpu, Save, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type AIStrategy = 'hybrid' | 'gpt5_only' | 'claude_only';

interface AIModelConfig {
  id: string;
  report_type: string;
  ai_strategy: AIStrategy;
  content_model: string;
  chart_model: string;
  description: string;
  use_cases: string[];
  is_active: boolean;
}

const LOVABLE_AI_MODELS = {
  gpt5: [
    { value: 'openai/gpt-5', label: 'GPT-5 (Latest)', description: 'Most powerful, best reasoning' },
    { value: 'openai/gpt-5-mini', label: 'GPT-5 Mini', description: 'Balanced cost & performance' },
    { value: 'openai/gpt-5-nano', label: 'GPT-5 Nano', description: 'Fastest & most affordable' },
  ],
  gemini: [
    { value: 'google/gemini-2.5-pro', label: 'Gemini 2.5 Pro', description: 'Best for complex reasoning' },
    { value: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash', description: 'Balanced & recommended' },
    { value: 'google/gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite', description: 'Fastest Gemini' },
  ],
  claude: [
    { value: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', description: 'Most capable Claude' },
    { value: 'claude-opus-4-1-20250805', label: 'Claude Opus 4.1', description: 'Highly intelligent' },
  ],
};

export default function AIModelRouting() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [configs, setConfigs] = useState<AIModelConfig[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ['ai-model-configs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('report_type_configs')
        .select('*')
        .order('report_type');
      
      if (error) throw error;
      return data as AIModelConfig[];
    },
  });

  // Update local state when data changes
  if (data && configs.length === 0) {
    setConfigs(data);
  }

  const updateMutation = useMutation({
    mutationFn: async (config: AIModelConfig) => {
      const { error } = await supabase
        .from('report_type_configs')
        .update({
          ai_strategy: config.ai_strategy,
          content_model: config.content_model,
          chart_model: config.chart_model,
        })
        .eq('id', config.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-model-configs'] });
      toast({
        title: "Configuration Updated",
        description: "AI model routing has been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStrategy = (reportType: string, strategy: AIStrategy) => {
    setConfigs(prev => prev.map(c => 
      c.report_type === reportType 
        ? { 
            ...c, 
            ai_strategy: strategy,
            content_model: strategy === 'gpt5_only' ? 'openai/gpt-5' : 
                          strategy === 'claude_only' ? 'claude-sonnet-4-5' : 
                          c.content_model,
            chart_model: strategy === 'gpt5_only' ? 'openai/gpt-5' : 
                        strategy === 'claude_only' ? 'claude-sonnet-4-5' : 
                        c.chart_model,
          }
        : c
    ));
  };

  const updateModel = (reportType: string, modelType: 'content' | 'chart', model: string) => {
    setConfigs(prev => prev.map(c => 
      c.report_type === reportType 
        ? { ...c, [`${modelType}_model`]: model }
        : c
    ));
  };

  const saveChanges = (config: AIModelConfig) => {
    updateMutation.mutate(config);
  };

  if (isLoading) {
    return <div className="container mx-auto p-6">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Cpu className="w-8 h-8" />
          AI Model Routing
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure which AI models to use for different report types
        </p>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>How AI Model Routing Works</AlertTitle>
        <AlertDescription>
          Choose the best AI strategy for each report type. Hybrid uses GPT-5 for structured content and Claude/Gemini for charts.
          GPT-5 Only is faster for technical reports. Claude Only is best for visual, beginner-friendly content.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6">
        {configs.map((config) => (
          <Card key={config.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="capitalize">
                  {config.report_type} Reports
                </CardTitle>
                <Badge variant={
                  config.ai_strategy === 'hybrid' ? 'default' :
                  config.ai_strategy === 'gpt5_only' ? 'secondary' :
                  'outline'
                }>
                  {config.ai_strategy.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
              <CardDescription>{config.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Strategy Selector */}
              <div>
                <Label className="text-base font-semibold mb-3 block">AI Strategy</Label>
                <RadioGroup 
                  value={config.ai_strategy}
                  onValueChange={(v) => updateStrategy(config.report_type, v as AIStrategy)}
                  className="space-y-3"
                >
                  <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition">
                    <RadioGroupItem value="hybrid" id={`${config.report_type}-hybrid`} className="mt-1" />
                    <Label htmlFor={`${config.report_type}-hybrid`} className="cursor-pointer flex-1">
                      <div className="font-semibold">Hybrid Strategy</div>
                      <p className="text-sm text-muted-foreground mt-1">
                        GPT-5 for content + Gemini/Claude for charts. Best balance of structure and visual appeal.
                      </p>
                    </Label>
                  </div>
                  <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition">
                    <RadioGroupItem value="gpt5_only" id={`${config.report_type}-gpt5`} className="mt-1" />
                    <Label htmlFor={`${config.report_type}-gpt5`} className="cursor-pointer flex-1">
                      <div className="font-semibold">GPT-5 Only</div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Fast, structured, technical. Ideal for documentation and API references.
                      </p>
                    </Label>
                  </div>
                  <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition">
                    <RadioGroupItem value="claude_only" id={`${config.report_type}-claude`} className="mt-1" />
                    <Label htmlFor={`${config.report_type}-claude`} className="cursor-pointer flex-1">
                      <div className="font-semibold">Claude Only</div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Visual, creative, beginner-friendly. Best for guides and explanations.
                      </p>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Model Selectors (for hybrid) */}
              {config.ai_strategy === 'hybrid' && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <Label className="mb-2 block">Content Model</Label>
                    <Select 
                      value={config.content_model}
                      onValueChange={(v) => updateModel(config.report_type, 'content', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">GPT-5 Models</div>
                        {LOVABLE_AI_MODELS.gpt5.map(m => (
                          <SelectItem key={m.value} value={m.value}>
                            <div>
                              <div>{m.label}</div>
                              <div className="text-xs text-muted-foreground">{m.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2 block">Chart Model</Label>
                    <Select 
                      value={config.chart_model}
                      onValueChange={(v) => updateModel(config.report_type, 'chart', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Gemini Models</div>
                        {LOVABLE_AI_MODELS.gemini.map(m => (
                          <SelectItem key={m.value} value={m.value}>
                            <div>
                              <div>{m.label}</div>
                              <div className="text-xs text-muted-foreground">{m.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Claude Models</div>
                        {LOVABLE_AI_MODELS.claude.map(m => (
                          <SelectItem key={m.value} value={m.value}>
                            <div>
                              <div>{m.label}</div>
                              <div className="text-xs text-muted-foreground">{m.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Use Cases */}
              <div className="pt-4 border-t">
                <Label className="text-sm font-medium mb-2 block">Recommended For</Label>
                <div className="flex flex-wrap gap-2">
                  {config.use_cases.map((useCase) => (
                    <Badge key={useCase} variant="outline" className="capitalize">
                      {useCase}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 border-t flex justify-end">
                <Button onClick={() => saveChanges(config)} disabled={updateMutation.isPending}>
                  <Save className="w-4 h-4 mr-2" />
                  {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
