import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const Settings = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your Lovable Cloud profile, alerts, and preferences.</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>Keep your contact details and organisation context current.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" placeholder="Alex Taylor" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" placeholder="Lovable Cloud" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input id="role" placeholder="CTO" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Region</Label>
                  <Input id="region" placeholder="United Kingdom" />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Textarea id="tags" placeholder="Cloud, Security, Data" rows={2} />
                </div>
              </CardContent>
              <CardFooter>
                <Button>Save profile</Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="preferences">
            <Card>
              <CardHeader>
                <CardTitle>Product preferences</CardTitle>
                <CardDescription>Configure defaults used in the report builder.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="default-type">Default report type</Label>
                    <Input id="default-type" defaultValue="Comparison" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="default-timeframe">Timeframe (days)</Label>
                    <Input id="default-timeframe" type="number" min={30} max={365} defaultValue={90} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="data-mode">Data mode</Label>
                    <Input id="data-mode" defaultValue="Guidance" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cache-ttl">Cache TTL (days)</Label>
                    <Input id="cache-ttl" type="number" min={7} max={90} defaultValue={30} />
                  </div>
                </div>
                <Button>Save preferences</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Email notifications</CardTitle>
                <CardDescription>Select the alerts you want to receive.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <NotificationRow label="New report ready" defaultChecked />
                <NotificationRow label="Report refreshed" defaultChecked />
                <NotificationRow label="Weekly insight digest" defaultChecked />
                <NotificationRow label="Partner recommendations" />
              </CardContent>
              <CardFooter>
                <Button>Save notifications</Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

interface NotificationRowProps {
  label: string;
  defaultChecked?: boolean;
}

const NotificationRow = ({ label, defaultChecked }: NotificationRowProps) => {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="text-sm">{label}</span>
      <Switch defaultChecked={defaultChecked} />
    </div>
  );
};

export default Settings;
