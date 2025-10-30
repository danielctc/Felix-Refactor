import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const AdminSettings = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Admin settings</h1>
          <p className="text-muted-foreground">Configure platform defaults, branding, and cache policies.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Brand & identity</CardTitle>
            <CardDescription>Values used across the hero banner and authentication flows.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="app-name">App name</Label>
              <Input id="app-name" defaultValue="Lovable Cloud" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand-logo">Brand logo URL</Label>
              <Input id="brand-logo" placeholder="https://.../logo.svg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-url">LOGIN_URL</Label>
              <Input id="login-url" placeholder="https://lovable.cloud/login" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hero-image">HERO_IMAGE_URL</Label>
              <Input id="hero-image" placeholder="https://.../hero.png" />
            </div>
          </CardContent>
          <CardFooter>
            <Button>Save branding</Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Regional defaults</CardTitle>
            <CardDescription>Ensure outputs stay aligned with UK requirements.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="region">Region</Label>
              <Input id="region" defaultValue="United Kingdom" />
            </div>
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="data-mode">Data mode</Label>
              <Input id="data-mode" defaultValue="Guidance" />
            </div>
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="cache-ttl">Cache TTL (days)</Label>
              <Input id="cache-ttl" type="number" min={7} max={90} defaultValue={30} />
            </div>
          </CardContent>
          <CardFooter>
            <Button>Save defaults</Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Platform notes</CardTitle>
            <CardDescription>Additional guidance for admins and operators.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea rows={5} placeholder="Document known issues, release notes, or SLA adjustments." />
            <div className="flex items-center gap-2">
              <Switch id="maintenance-mode" />
              <Label htmlFor="maintenance-mode">Enable maintenance banner</Label>
            </div>
          </CardContent>
          <CardFooter>
            <Button>Save notes</Button>
          </CardFooter>
        </Card>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
