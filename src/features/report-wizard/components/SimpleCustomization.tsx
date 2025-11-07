import { UseFormReturn, FieldValues, Path } from "react-hook-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface SimpleCustomizationProps<T extends FieldValues> {
  form: UseFormReturn<T>;
}

const DETAIL_LEVELS = [
  { value: "brief", label: "Brief", description: "Concise overview (~1000 words)" },
  { value: "balanced", label: "Balanced", description: "Standard analysis (~2500 words)" },
  { value: "comprehensive", label: "Comprehensive", description: "Detailed evaluation (~5000 words)" },
];

const THEMES = [
  { value: "default", label: "Default", description: "Clean and professional" },
  { value: "professional", label: "Professional", description: "Corporate and formal" },
  { value: "vibrant", label: "Vibrant", description: "Bold and engaging" },
];

const AUDIENCES = [
  { value: "technical", label: "Technical", description: "Developer/architect focus" },
  { value: "business", label: "Business", description: "Management focus" },
  { value: "executive", label: "Executive", description: "C-level focus" },
];

export function SimpleCustomization<T extends FieldValues>({ form }: SimpleCustomizationProps<T>) {
  const maximumDetailEnabled = form.watch("maximumDetail" as Path<T>);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customisation</CardTitle>
        <CardDescription>Adjust report detail and presentation</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <FormField
          control={form.control}
          name={"maximumDetail" as Path<T>}
          render={({ field }) => (
            <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-4 bg-primary/5">
              <div className="space-y-1">
                <FormLabel className="text-base font-semibold">Maximum Detail Mode</FormLabel>
                <FormDescription className="text-sm">
                  Generate extremely detailed reports (15,000+ words, 40-60 charts).
                  <br />
                  <span className="text-xs text-muted-foreground">⚠️ Takes 5-10 minutes. Uses all available AI tools and data sources.</span>
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={!!field.value}
                  onCheckedChange={field.onChange}
                  className="data-[state=checked]:bg-primary"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={"detailLevel" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Detail Level</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                value={(field.value as string) || "balanced"}
                disabled={!!maximumDetailEnabled}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select detail level" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {DETAIL_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <div className="flex flex-col">
                        <span>{level.label}</span>
                        <span className="text-xs text-muted-foreground">{level.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                {maximumDetailEnabled 
                  ? "Disabled when Maximum Detail is enabled" 
                  : "Controls the depth of analysis and explanation"}
              </FormDescription>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={"chartDensity" as Path<T>}
          render={({ field }) => {
            const value = (field.value as number) || 10;
            return (
              <FormItem>
                <FormLabel>Chart Density</FormLabel>
                <FormControl>
                  <div className="space-y-3">
                    <Slider
                      min={3}
                      max={20}
                      step={1}
                      value={[value]}
                      onValueChange={(vals) => field.onChange(vals[0])}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Minimal (3-5 charts)</span>
                      <span>Standard ({value} charts)</span>
                      <span>Maximum (15-20 charts)</span>
                    </div>
                  </div>
                </FormControl>
                <FormDescription>Number of data visualisations to include</FormDescription>
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name={"audience" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target Audience</FormLabel>
              <Select onValueChange={field.onChange} value={(field.value as string) || "business"}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select audience" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {AUDIENCES.map((audience) => (
                    <SelectItem key={audience.value} value={audience.value}>
                      <div className="flex flex-col">
                        <span>{audience.label}</span>
                        <span className="text-xs text-muted-foreground">{audience.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>Adjusts tone and technical depth</FormDescription>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={"theme" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Visual Theme</FormLabel>
              <Select onValueChange={field.onChange} value={(field.value as string) || "default"}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {THEMES.map((theme) => (
                    <SelectItem key={theme.value} value={theme.value}>
                      <div className="flex flex-col">
                        <span>{theme.label}</span>
                        <span className="text-xs text-muted-foreground">{theme.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>Overall look and feel of the report</FormDescription>
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
