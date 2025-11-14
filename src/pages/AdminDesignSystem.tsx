import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import {
  Button,
} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useDesignSystem } from "@/features/design-system/DesignSystemProvider";
import type {
  ColorTokenName,
  ThemeMode,
} from "@/features/design-system/types";
import {
  ensureHslFormat,
  hexToHsl,
  hslToHex,
} from "@/features/design-system/utils";
import {
  CheckCircle2,
  Loader2,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

const colorGroups: {
  title: string;
  description: string;
  tokens: { token: ColorTokenName; label: string }[];
}[] = [
  {
    title: "Surfaces",
    description: "Backgrounds and base foreground colors.",
    tokens: [
      { token: "background", label: "App background" },
      { token: "foreground", label: "Primary text" },
      { token: "card", label: "Card background" },
      { token: "card-foreground", label: "Card text" },
      { token: "popover", label: "Popover background" },
      { token: "popover-foreground", label: "Popover text" },
    ],
  },
  {
    title: "Primary actions",
    description: "Primary buttons and emphasis states.",
    tokens: [
      { token: "primary", label: "Primary" },
      { token: "primary-foreground", label: "Primary text" },
      { token: "secondary", label: "Secondary" },
      { token: "secondary-foreground", label: "Secondary text" },
      { token: "accent", label: "Accent" },
      { token: "accent-foreground", label: "Accent text" },
    ],
  },
  {
    title: "Application chrome",
    description: "Borders, rings and muted surfaces.",
    tokens: [
      { token: "muted", label: "Muted" },
      { token: "muted-foreground", label: "Muted text" },
      { token: "border", label: "Border" },
      { token: "input", label: "Inputs" },
      { token: "ring", label: "Focus ring" },
      { token: "destructive", label: "Destructive" },
      { token: "destructive-foreground", label: "Destructive text" },
    ],
  },
  {
    title: "Sidebar",
    description: "Navigation specific tokens.",
    tokens: [
      { token: "sidebar-background", label: "Sidebar background" },
      { token: "sidebar-foreground", label: "Sidebar text" },
      { token: "sidebar-primary", label: "Sidebar primary" },
      {
        token: "sidebar-primary-foreground",
        label: "Sidebar primary text",
      },
      { token: "sidebar-accent", label: "Sidebar accent" },
      {
        token: "sidebar-accent-foreground",
        label: "Sidebar accent text",
      },
      { token: "sidebar-border", label: "Sidebar border" },
      { token: "sidebar-ring", label: "Sidebar focus ring" },
    ],
  },
  {
    title: "Statuses",
    description: "Feedback colors for success, warnings and info.",
    tokens: [
      { token: "success", label: "Success" },
      { token: "success-foreground", label: "Success text" },
      { token: "warning", label: "Warning" },
      { token: "warning-foreground", label: "Warning text" },
      { token: "info", label: "Info" },
      { token: "info-foreground", label: "Info text" },
    ],
  },
];

interface ColorFieldProps {
  mode: ThemeMode;
  token: ColorTokenName;
  label: string;
}

const ColorField = ({ mode, token, label }: ColorFieldProps) => {
  const { tokens, updateColor, loading, saving } = useDesignSystem();
  const hslValue = tokens.colors[mode][token];
  const [textValue, setTextValue] = useState(hslValue);

  useEffect(() => {
    setTextValue(hslValue);
  }, [hslValue]);

  const handleBlur = () => {
    const formatted = ensureHslFormat(textValue);
    if (!formatted) {
      setTextValue(hslValue);
      toast.error("Please provide a valid HSL value or hex code.");
      return;
    }
    updateColor(mode, token, formatted);
  };

  const handleColorPicker = (value: string) => {
    const hsl = hexToHsl(value);
    if (hsl) {
      updateColor(mode, token, hsl);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-sm font-semibold">{label}</CardTitle>
        <CardDescription className="font-mono text-xs">
          --{token}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div
            className="h-12 w-12 rounded-md border"
            style={{ backgroundColor: `hsl(${hslValue})` }}
            aria-hidden
          />
          <input
            type="color"
            className="h-12 w-12 cursor-pointer rounded-md border"
            value={hslToHex(hslValue)}
            onChange={(event) => handleColorPicker(event.target.value)}
            disabled={loading || saving}
            aria-label={`${label} color picker`}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${mode}-${token}-input`}>HSL value</Label>
          <Input
            id={`${mode}-${token}-input`}
            value={textValue}
            placeholder="221 83% 53%"
            onChange={(event) => setTextValue(event.target.value)}
            onBlur={handleBlur}
            disabled={loading || saving}
          />
        </div>
      </CardContent>
    </Card>
  );
};

const ColorGroup = ({
  mode,
  title,
  description,
  tokens,
}: {
  mode: ThemeMode;
  title: string;
  description: string;
  tokens: { token: ColorTokenName; label: string }[];
}) => (
  <div className="space-y-3">
    <div>
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground/80">{description}</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {tokens.map(({ token, label }) => (
        <ColorField key={`${mode}-${token}`} mode={mode} token={token} label={label} />
      ))}
    </div>
  </div>
);

const TypographyControls = () => {
  const { tokens, updateFont, updateTypographyScale, loading, saving } =
    useDesignSystem();
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Font families</CardTitle>
          <CardDescription>
            Provide full fallback stacks to guarantee consistent rendering.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="font-sans">Sans / body</Label>
            <Input
              id="font-sans"
              value={tokens.typography.fontFamilies.sans}
              onChange={(event) => updateFont("sans", event.target.value)}
              disabled={loading || saving}
              placeholder="'Inter', 'Helvetica Neue', Arial, sans-serif"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="font-heading">Headings</Label>
            <Input
              id="font-heading"
              value={tokens.typography.fontFamilies.heading}
              onChange={(event) => updateFont("heading", event.target.value)}
              disabled={loading || saving}
              placeholder="'Sora', 'Inter', sans-serif"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="font-mono">Monospace</Label>
            <Input
              id="font-mono"
              value={tokens.typography.fontFamilies.mono}
              onChange={(event) => updateFont("mono", event.target.value)}
              disabled={loading || saving}
              placeholder="'Fira Code', 'SFMono-Regular', monospace"
            />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rhythm</CardTitle>
          <CardDescription>
            Control the base font size and default line height.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="base-font-size">Base font size</Label>
            <Input
              id="base-font-size"
              value={tokens.typography.baseFontSize}
              onChange={(event) =>
                updateTypographyScale({ baseFontSize: event.target.value })
              }
              disabled={loading || saving}
              placeholder="1rem"
            />
            <p className="text-xs text-muted-foreground">
              Applied to the <code>body</code> element.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="line-height">Line height</Label>
            <Input
              id="line-height"
              value={tokens.typography.lineHeight}
              onChange={(event) =>
                updateTypographyScale({ lineHeight: event.target.value })
              }
              disabled={loading || saving}
              placeholder="1.5"
            />
            <p className="text-xs text-muted-foreground">
              Unitless values scale with the current font size.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const EffectsControls = () => {
  const { tokens, updateRadius, loading, saving } = useDesignSystem();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Border radius</CardTitle>
        <CardDescription>
          Tailwind radius utilities map to this base token.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="radius">Base radius</Label>
        <Input
          id="radius"
          value={tokens.radii.base}
          onChange={(event) => updateRadius(event.target.value)}
          disabled={loading || saving}
          placeholder="0.5rem"
        />
        <p className="text-xs text-muted-foreground">
          <code>lg</code>, <code>md</code> and <code>sm</code> radii are derived from this value.
        </p>
      </CardContent>
    </Card>
  );
};

const DesignPreview = () => {
  const cards = useMemo(
    () => [
      {
        title: "Lead generation",
        subtitle: "Marketing automation",
        body: "Optimise nurture journeys and surface conversion moments with AI-crafted playbooks.",
        badge: "Opportunity",
      },
      {
        title: "Operations control",
        subtitle: "Realtime telemetry",
        body: "Streaming dashboards expose latency, throughput and cost anomalies before they impact SLAs.",
        badge: "Signal",
      },
    ],
    []
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Live preview
          </div>
          <CardTitle className="font-heading text-2xl">
            System tokens in action
          </CardTitle>
          <CardDescription>
            Update any value to see the interface respond instantly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
            >
              <Badge className="mb-2" variant="secondary">
                {card.badge}
              </Badge>
              <h4 className="font-heading text-lg font-semibold">
                {card.title}
              </h4>
              <p className="text-sm text-muted-foreground">{card.subtitle}</p>
              <p className="mt-2 text-sm leading-relaxed">{card.body}</p>
              <div className="mt-4 flex gap-2">
                <Button size="sm">Primary CTA</Button>
                <Button variant="outline" size="sm">
                  Secondary
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <div className="space-y-4">
        <div className="rounded-xl border bg-background p-6">
          <p className="font-heading text-xl font-semibold">Light theme</p>
          <p className="text-sm text-muted-foreground">
            Tailwind utilities reference the live CSS custom properties.
          </p>
          <div className="mt-4 grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span>Primary</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--primary))`, color: `hsl(var(--primary-foreground))` }}>
                hsl(var(--primary))
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Success</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--success))`, color: `hsl(var(--success-foreground))` }}>
                hsl(var(--success))
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Warning</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--warning))`, color: `hsl(var(--warning-foreground))` }}>
                hsl(var(--warning))
              </span>
            </div>
          </div>
        </div>
        <div className="dark rounded-xl border bg-background p-6">
          <p className="font-heading text-xl font-semibold text-foreground">
            Dark theme
          </p>
          <p className="text-sm text-muted-foreground">
            Scoped <code>.dark</code> previews pull from the same tokens.
          </p>
          <div className="mt-4 grid gap-2 text-sm text-foreground">
            <div className="flex items-center justify-between">
              <span>Primary</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--primary))`, color: `hsl(var(--primary-foreground))` }}>
                hsl(var(--primary))
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Info</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--info))`, color: `hsl(var(--info-foreground))` }}>
                hsl(var(--info))
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Destructive</span>
              <span className="rounded-md px-2 py-1 font-mono text-xs" style={{ backgroundColor: `hsl(var(--destructive))`, color: `hsl(var(--destructive-foreground))` }}>
                hsl(var(--destructive))
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AdminDesignSystem() {
  const { loading: adminLoading, isSuperadmin } = useRequireAdmin({ 
    requireSuperadmin: true 
  });
  const { 
    loading, 
    saving, 
    error, 
    hasChanges, 
    resetToDefaults, 
    saveTokens, 
    refreshTokens,
    exportTheme,
    importTheme 
  } = useDesignSystem();
  const [activeThemeTab, setActiveThemeTab] = useState<ThemeMode>("light");

  const handleSave = async () => {
    try {
      await saveTokens();
      toast.success("Design system saved and verified", {
        description: "Your changes have been persisted to the database"
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      toast.error(`Failed to save changes`, {
        description: errorMsg
      });
    }
  };

  const handleReset = async () => {
    resetToDefaults();
    toast("Defaults loaded", {
      description: "Remember to save to persist these changes.",
    });
  };

  const handleRefresh = async () => {
    try {
      await refreshTokens();
      toast.success("Synced with database", {
        description: "Loaded the latest saved design system configuration"
      });
    } catch (err) {
      toast.error("Failed to sync", {
        description: "Could not load latest values from database"
      });
    }
  };

  const handleExport = () => {
    try {
      exportTheme();
      toast.success("Theme exported", {
        description: "Design system downloaded as JSON file"
      });
    } catch (err) {
      toast.error("Export failed", {
        description: "Could not export design system"
      });
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content);
        
        // Extract tokens from theme file format
        const tokens = parsed.tokens || parsed;
        
        importTheme(tokens);
        toast.success("Theme imported", {
          description: "Design system loaded. Remember to save to persist."
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Invalid file format";
        toast.error("Import failed", {
          description: errorMsg
        });
      }
    };
    reader.readAsText(file);
    
    // Reset input so the same file can be imported again
    event.target.value = "";
  };

  if (adminLoading || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!isSuperadmin) {
    return null;
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Design system controls"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Design system" },
        ]}
        description={
          <p className="max-w-2xl text-sm text-muted-foreground">
            Define the platform colour palette, typography and radii from a single admin hub. Updates propagate instantly across
            Tailwind utilities and custom components.
          </p>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
              id="theme-import"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => document.getElementById("theme-import")?.click()}
              disabled={loading || saving}
            >
              Import theme
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              disabled={loading || saving}
            >
              Export theme
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleRefresh}
              disabled={loading || saving}
            >
              <RefreshCcw className="mr-2 h-4 w-4" /> Sync latest
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={loading}
            >
              Reset to defaults
            </Button>
            <Button 
              type="button" 
              onClick={handleSave} 
              disabled={!hasChanges || saving}
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        }
        headerContent={
          <div className="space-y-2">
            {error && (
              <Alert className="border-destructive/50 bg-destructive/10">
                <AlertTitle className="text-sm font-semibold">Error</AlertTitle>
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading saved tokens…
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                CSS variables & Tailwind tokens stay in sync
              </div>
              <div className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-warning" />
                Designers can iterate without code deploys
              </div>
            </div>
          </div>
        }
      >
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Design system fallback</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs
          value={activeThemeTab}
          onValueChange={(value) => setActiveThemeTab(value as ThemeMode)}
        >
          <TabsList>
            <TabsTrigger value="light">Light theme</TabsTrigger>
            <TabsTrigger value="dark">Dark theme</TabsTrigger>
          </TabsList>
          <TabsContent value="light" className="mt-6">
            <ScrollArea className="h-[520px] rounded-lg border p-6">
              <div className="space-y-8">
                {colorGroups.map((group) => (
                  <ColorGroup
                    key={`light-${group.title}`}
                    mode="light"
                    title={group.title}
                    description={group.description}
                    tokens={group.tokens}
                  />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
          <TabsContent value="dark" className="mt-6">
            <ScrollArea className="h-[520px] rounded-lg border p-6">
              <div className="space-y-8">
                {colorGroups.map((group) => (
                  <ColorGroup
                    key={`dark-${group.title}`}
                    mode="dark"
                    title={group.title}
                    description={group.description}
                    tokens={group.tokens}
                  />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        <Separator />

        <TypographyControls />

        <EffectsControls />

        <DesignPreview />
      </DashboardPage>
    </DashboardLayout>
  );
}

