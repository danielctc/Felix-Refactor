import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const prompts = [
  {
    name: "Comparison default",
    version: "v1.4",
    scope: "global",
    isActive: true,
    updated: "2 hours ago",
  },
  {
    name: "Vendor override",
    version: "v1.1",
    scope: "type",
    isActive: true,
    updated: "Yesterday",
  },
  {
    name: "Tenant RetailCo",
    version: "v0.9",
    scope: "tenant",
    isActive: false,
    updated: "5 days ago",
  },
];

const AdminPrompts = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Prompts</h1>
            <p className="text-muted-foreground">Manage C1 prompt versions, activation, and rollback.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">Test build</Button>
            <Button>Create prompt</Button>
          </div>
        </div>

        <Tabs defaultValue="table" className="space-y-6">
          <TabsList>
            <TabsTrigger value="table">Prompt table</TabsTrigger>
            <TabsTrigger value="editor">Editor</TabsTrigger>
          </TabsList>

          <TabsContent value="table">
            <Card>
              <CardHeader>
                <CardTitle>Prompt catalogue</CardTitle>
                <CardDescription>Activation state and scope for each prompt variant.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Scope</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prompts.map((prompt) => (
                      <TableRow key={prompt.name}>
                        <TableCell className="font-medium">{prompt.name}</TableCell>
                        <TableCell>{prompt.version}</TableCell>
                        <TableCell className="capitalize">{prompt.scope}</TableCell>
                        <TableCell>
                          <Badge variant={prompt.isActive ? "secondary" : "outline"}>
                            {prompt.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>{prompt.updated}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="link" className="px-0 text-sm">Activate</Button>
                          <Button variant="link" className="px-0 text-sm">Duplicate</Button>
                          <Button variant="link" className="px-0 text-sm">Rollback</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="editor">
            <Card>
              <CardHeader>
                <CardTitle>Prompt editor</CardTitle>
                <CardDescription>Update content and maintain version history.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="prompt-name">Name</Label>
                    <Input id="prompt-name" placeholder="Comparison default" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prompt-scope">Scope</Label>
                    <Input id="prompt-scope" placeholder="global | type | tenant" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prompt-version">Version</Label>
                    <Input id="prompt-version" placeholder="v1.5" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prompt-sha">SHA256</Label>
                    <Input id="prompt-sha" placeholder="autogenerated" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prompt-content">Content</Label>
                  <Textarea id="prompt-content" rows={10} placeholder="Prompt body with placeholders like {{HERO_IMAGE_URL}}" />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline">Preview</Button>
                  <Button>Save and activate</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <p className="text-xs text-muted-foreground text-center">Guidance only — not a contract.</p>
      </div>
    </DashboardLayout>
  );
};

export default AdminPrompts;
