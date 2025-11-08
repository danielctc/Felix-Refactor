import { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AdvancedCustomizationProps<T = any> {
  form: UseFormReturn<T>;
}

const GOOGLE_FONTS = [
  { value: "Inter", label: "Inter (Modern Sans)" },
  { value: "Sora", label: "Sora (Geometric)" },
  { value: "Playfair Display", label: "Playfair Display (Serif)" },
  { value: "Merriweather", label: "Merriweather (Serif)" },
  { value: "Roboto", label: "Roboto (Classic)" },
  { value: "Open Sans", label: "Open Sans (Friendly)" },
  { value: "Lato", label: "Lato (Professional)" },
  { value: "Montserrat", label: "Montserrat (Bold)" },
  { value: "Poppins", label: "Poppins (Rounded)" },
  { value: "Source Sans Pro", label: "Source Sans Pro (Readable)" },
  { value: "Work Sans", label: "Work Sans (Contemporary)" },
  { value: "DM Sans", label: "DM Sans (Clean)" },
];

const MONO_FONTS = [
  { value: "Fira Code", label: "Fira Code" },
  { value: "JetBrains Mono", label: "JetBrains Mono" },
  { value: "Roboto Mono", label: "Roboto Mono" },
  { value: "Source Code Pro", label: "Source Code Pro" },
  { value: "IBM Plex Mono", label: "IBM Plex Mono" },
];

const COLOR_PALETTES = [
  { value: "default", label: "Default (Blue & Green)", preview: "bg-gradient-to-r from-blue-500 via-green-500 to-orange-500" },
  { value: "professional", label: "Professional (Navy & Teal)", preview: "bg-gradient-to-r from-blue-900 via-teal-600 to-red-900" },
  { value: "vibrant", label: "Vibrant (Bright)", preview: "bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500" },
  { value: "pastel", label: "Pastel (Soft)", preview: "bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300" },
  { value: "monochrome", label: "Monochrome (Grayscale)", preview: "bg-gradient-to-r from-gray-700 via-gray-500 to-gray-300" },
  { value: "custom", label: "Custom Colors", preview: "bg-gradient-to-r from-yellow-400 via-red-500 to-pink-500" },
];

export function AdvancedCustomization<T = any>({ form }: AdvancedCustomizationProps<T>) {
  const control = form.control as any;
  
  return (
    <div className="space-y-6">
      {/* Layout Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Layout Configuration</CardTitle>
          <CardDescription>
            Control the overall structure and spacing of your report
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={control}
              name="layout.density"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Density</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "comfortable")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select density" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="compact">Compact</SelectItem>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="spacious">Spacious</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Spacing between sections
                  </FormDescription>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="layout.columnCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Columns</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "auto")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select columns" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="single">Single Column</SelectItem>
                      <SelectItem value="two-column">Two Column</SelectItem>
                      <SelectItem value="auto">Auto (Responsive)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={control}
              name="layout.cardStyle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Card Style</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "minimal")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select card style" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="minimal">Minimal</SelectItem>
                      <SelectItem value="elevated">Elevated (Shadow)</SelectItem>
                      <SelectItem value="bordered">Bordered</SelectItem>
                      <SelectItem value="glass">Glass (Blur)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="layout.maxWidth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Width</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "default")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select max width" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="default">Default (1280px)</SelectItem>
                      <SelectItem value="wide">Wide (1536px)</SelectItem>
                      <SelectItem value="full">Full Width</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Typography Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Typography</CardTitle>
          <CardDescription>
            Customize fonts and text styling
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            control={control}
            name="typography.headingFont"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Heading Font</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "Inter")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select heading font" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {GOOGLE_FONTS.map((font) => (
                      <SelectItem key={font.value} value={font.value}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="typography.bodyFont"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Body Font</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "Inter")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select body font" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {GOOGLE_FONTS.map((font) => (
                      <SelectItem key={font.value} value={font.value}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="typography.monoFont"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Monospace Font (for code/metrics)</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "Fira Code")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select mono font" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {MONO_FONTS.map((font) => (
                      <SelectItem key={font.value} value={font.value}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={control}
              name="typography.scale"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type Scale</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "medium")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select scale" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="small">Small (Compact)</SelectItem>
                      <SelectItem value="medium">Medium (Standard)</SelectItem>
                      <SelectItem value="large">Large (Readable)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="typography.headingWeight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Heading Weight</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "semibold")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select weight" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="normal">Normal (400)</SelectItem>
                      <SelectItem value="semibold">Semibold (600)</SelectItem>
                      <SelectItem value="bold">Bold (700)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Chart Styling */}
      <Card>
        <CardHeader>
          <CardTitle>Chart Styling</CardTitle>
          <CardDescription>
            Configure chart appearance and colors
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            control={control}
            name="chartStyle.colorPalette"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Color Palette</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "default")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select palette" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {COLOR_PALETTES.map((palette) => (
                      <SelectItem key={palette.value} value={palette.value}>
                        <div className="flex items-center gap-2">
                          <div className={`w-12 h-4 rounded ${palette.preview}`} />
                          {palette.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Choose a color scheme for all charts
                </FormDescription>
              </FormItem>
            )}
          />

          <div className="grid grid-cols-3 gap-4">
            <FormField
              control={control}
              name="chartStyle.showGrid"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Grid Lines</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="chartStyle.showLegend"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Legend</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="chartStyle.chartType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Chart Version</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "v2")}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select version" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="v1">V1 (Legacy)</SelectItem>
                      <SelectItem value="v2">V2 (Modern)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Component Toggles */}
      <Card>
        <CardHeader>
          <CardTitle>Component Visibility</CardTitle>
          <CardDescription>
            Show or hide specific UI components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={control}
              name="components.showMiniCards"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <FormLabel>Mini Cards (KPIs)</FormLabel>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="components.showAccordions"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <FormLabel>Accordions</FormLabel>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="components.showTables"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <FormLabel>Tables</FormLabel>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="components.showQuotes"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <FormLabel>Quotes/Testimonials</FormLabel>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="components.showBadges"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-3">
                  <FormLabel>Badges/Tags</FormLabel>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="components.maxChartsPerSection"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Charts/Section</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormDescription>
                    Chart density is automatically optimized per report type
                  </FormDescription>
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Maximum Detail Settings */}
      <Card className="border-2 border-primary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🚀 Maximum Detail Level
          </CardTitle>
          <CardDescription>
            Push the limits - generate the most comprehensive reports possible
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            control={control}
            name="maxDetailLevel.wordCount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Word Count Target</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "standard")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select word count" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="standard">Standard (3,000 words)</SelectItem>
                    <SelectItem value="extended">Extended (6,000 words)</SelectItem>
                    <SelectItem value="maximum">Maximum (10,000+ words)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Higher word counts = more detailed analysis (takes longer)
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="maxDetailLevel.contextDepth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Context Research Depth</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "normal")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select depth" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="normal">Normal (Use existing context)</SelectItem>
                    <SelectItem value="deep">Deep (Enhanced research)</SelectItem>
                    <SelectItem value="exhaustive">Exhaustive (Maximum research)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Exhaustive mode relies on deep web research only (no Rube insights)
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="maxDetailLevel.chartCount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Chart Generation Target</FormLabel>
                <Select onValueChange={field.onChange} value={String(field.value || "standard")}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select chart count" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="standard">Standard (4-6 charts)</SelectItem>
                    <SelectItem value="high">High (8-12 charts)</SelectItem>
                    <SelectItem value="maximum">Maximum (15-20+ charts)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                More charts = more visual insights but longer generation time
                </FormDescription>
              </FormItem>
            )}
          />

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <p className="text-sm font-semibold">⚡ Maximum Configuration Impact:</p>
            <ul className="text-xs space-y-1 text-muted-foreground">
              <li>• Generation time: 3-5 minutes (vs 30-60 seconds standard)</li>
              <li>• Credits used: 2-3x normal (comprehensive research)</li>
              <li>• Output size: 10,000+ words, 20+ charts, 50+ metrics</li>
              <li>• Context usage: 100% of available slots (50 items)</li>
              <li>• Token budget: ~12,000 output tokens (vs 5,000 standard)</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
