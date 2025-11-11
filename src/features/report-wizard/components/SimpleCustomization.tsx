import { UseFormReturn, FieldValues, Path } from "react-hook-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface SimpleCustomizationProps<T extends FieldValues> {
  form: UseFormReturn<T>;
}

const THEMES = [
  { value: "default", label: "Default", description: "Clean and professional" },
  { value: "professional", label: "Professional", description: "Corporate and formal" },
  { value: "vibrant", label: "Vibrant", description: "Bold and engaging" },
];

export function SimpleCustomization<T extends FieldValues>({ form }: SimpleCustomizationProps<T>) {
  const maximumDetailEnabled = form.watch("maximumDetail" as Path<T>);
  const toneValue = form.watch("tone" as Path<T>) || 50;
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customisation</CardTitle>
        <CardDescription>Adjust report tone and presentation</CardDescription>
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
          name={"tone" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Report Tone</FormLabel>
              <FormControl>
                <div className="space-y-3">
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[Number(field.value) || 50]}
                    onValueChange={(vals) => field.onChange(vals[0])}
                    disabled={!!maximumDetailEnabled}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Simple & Accessible</span>
                    <span className="font-medium text-foreground">
                      {Number(toneValue) < 33 ? "Simple" : Number(toneValue) > 66 ? "Technical" : "Balanced"}
                    </span>
                    <span>Technical & Detailed</span>
                  </div>
                </div>
              </FormControl>
              <FormDescription>
                {maximumDetailEnabled 
                  ? "Disabled when Maximum Detail is enabled" 
                  : "Slide left for simpler language, right for more technical depth"}
              </FormDescription>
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
