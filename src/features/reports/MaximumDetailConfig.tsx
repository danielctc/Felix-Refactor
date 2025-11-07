import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { useState } from "react";

interface MaximumDetailConfig {
  enabled: boolean;
  wordCount: number;
  chartCount: number;
  toolEnrichment: boolean;
  socialIntelligence: boolean;
}

interface MaximumDetailConfigProps {
  value: MaximumDetailConfig;
  onChange: (config: MaximumDetailConfig) => void;
}

export function MaximumDetailConfig({ value, onChange }: MaximumDetailConfigProps) {
  const [config, setConfig] = useState<MaximumDetailConfig>(value);

  const updateConfig = (updates: Partial<MaximumDetailConfig>) => {
    const newConfig = { ...config, ...updates };
    setConfig(newConfig);
    onChange(newConfig);
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="max-detail-enabled" className="text-base font-semibold">
            Maximum Detail Mode
          </Label>
          <Switch
            id="max-detail-enabled"
            checked={config.enabled}
            onCheckedChange={(enabled) => updateConfig({ enabled })}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Generate extremely detailed reports (15,000-20,000 words, 40-60 charts)
        </p>
      </div>

      {config.enabled && (
        <>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="word-count">Target Word Count</Label>
              <span className="text-sm font-medium">{config.wordCount.toLocaleString()} words</span>
            </div>
            <Slider
              id="word-count"
              min={5000}
              max={20000}
              step={1000}
              value={[config.wordCount]}
              onValueChange={([wordCount]) => updateConfig({ wordCount })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Standard (5K)</span>
              <span>Extended (10K)</span>
              <span>Maximum (20K)</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="chart-count">Target Chart Count</Label>
              <span className="text-sm font-medium">{config.chartCount} charts</span>
            </div>
            <Slider
              id="chart-count"
              min={10}
              max={60}
              step={5}
              value={[config.chartCount]}
              onValueChange={([chartCount]) => updateConfig({ chartCount })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Basic (10)</span>
              <span>Enhanced (30)</span>
              <span>Comprehensive (60)</span>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="tool-enrichment">Real-Time Intelligence</Label>
                <p className="text-xs text-muted-foreground">
                  Enrich with Perplexity, Tavily, and Firecrawl data
                </p>
              </div>
              <Switch
                id="tool-enrichment"
                checked={config.toolEnrichment}
                onCheckedChange={(toolEnrichment) => updateConfig({ toolEnrichment })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="social-intelligence">Social Intelligence</Label>
                <p className="text-xs text-muted-foreground">
                  Include Reddit sentiment & GitHub activity
                </p>
              </div>
              <Switch
                id="social-intelligence"
                checked={config.socialIntelligence}
                onCheckedChange={(socialIntelligence) => updateConfig({ socialIntelligence })}
              />
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

export const defaultMaxDetailConfig: MaximumDetailConfig = {
  enabled: false,
  wordCount: 15000,
  chartCount: 40,
  toolEnrichment: true,
  socialIntelligence: true,
};
