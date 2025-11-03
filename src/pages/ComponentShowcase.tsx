import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { ReportSummaryCard } from "@/features/dashboards/c1/components/ReportSummaryCard";
import { SkillsRadarCard } from "@/features/dashboards/c1/components/SkillsRadarCard";
import { SentimentQuotesCard } from "@/features/dashboards/c1/components/SentimentQuotesCard";
import { CostBreakdownCard } from "@/features/dashboards/c1/components/CostBreakdownCard";
import { PartnersCard } from "@/features/dashboards/c1/components/PartnersCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, 
  RadialBarChart, RadialBar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarAngleAxis
} from "recharts";
import { AlertCircle, CheckCircle2, Info, Upload, Download, Share2, Heart, Star, Zap } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

function ComponentShowcaseContent() {
  const { loading } = useRequireAdmin();

  if (loading) return null;

  const sampleSkillsData = [
    { name: "Cloud Architecture", score: 85 },
    { name: "Security", score: 92 },
    { name: "DevOps", score: 78 },
    { name: "Data Engineering", score: 88 },
    { name: "Cost Optimization", score: 75 },
    { name: "Automation", score: 90 },
  ];

  const sampleSentimentQuotes = [
    {
      quote: "Their cloud migration expertise saved us months of work and significantly reduced our costs.",
      sentiment: "positive" as const,
      source: "CTO, Fortune 500 Company",
    },
    {
      quote: "The security implementation was comprehensive and exceeded our compliance requirements.",
      sentiment: "positive" as const,
      source: "CISO, Healthcare Provider",
    },
    {
      quote: "Response time for critical issues needs improvement.",
      sentiment: "negative" as const,
      source: "DevOps Lead, Tech Startup",
    },
  ];

  const sampleCostItems = [
    { label: "Infrastructure", amount: 45000, period: "monthly" },
    { label: "Licensing", amount: 12000, period: "monthly" },
    { label: "Support & Maintenance", amount: 8500, period: "monthly" },
  ];

  const samplePartners = [
    {
      id: "1",
      name: "CloudMasters Global",
      category: "Cloud Migration Specialist",
      offering: "End-to-end AWS cloud migration with zero-downtime guarantee",
      tier: "premier" as const,
      sponsored: true,
      verified_level: "platinum",
      domain_verified: true,
      updated_at: new Date().toISOString(),
      badges: ["AWS Premier Partner", "ISO 27001"],
      tags: ["cloud-migration", "devops"],
      summary: "Leading cloud transformation partner with 500+ successful migrations",
      impact: "Reduced infrastructure costs by 40%",
      profile_link: "/partners/cloudmasters",
      clinic_link: "/book/cloudmasters",
    },
  ];

  // Sample data for charts
  const lineChartData = [
    { month: "Jan", revenue: 4000, expenses: 2400 },
    { month: "Feb", revenue: 3000, expenses: 1398 },
    { month: "Mar", revenue: 2000, expenses: 9800 },
    { month: "Apr", revenue: 2780, expenses: 3908 },
    { month: "May", revenue: 1890, expenses: 4800 },
    { month: "Jun", revenue: 2390, expenses: 3800 },
  ];

  const barChartData = [
    { name: "AWS", value: 450 },
    { name: "Azure", value: 320 },
    { name: "GCP", value: 180 },
    { name: "Oracle", value: 95 },
  ];

  const pieChartData = [
    { name: "Compute", value: 400 },
    { name: "Storage", value: 300 },
    { name: "Network", value: 200 },
    { name: "Other", value: 100 },
  ];

  const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))", "hsl(var(--muted))"];

  const radialChartData = [
    { name: 'Completed', value: 75, fill: 'hsl(var(--primary))' },
    { name: 'In Progress', value: 50, fill: 'hsl(var(--chart-2))' },
    { name: 'Pending', value: 25, fill: 'hsl(var(--chart-3))' },
  ];

  const singleRadialData = [
    { name: 'Progress', value: 68, fill: 'hsl(var(--primary))' }
  ];

  return (
    <DashboardPage title="Component Showcase" description="Complete library of all Thesys charts, forms, and UI components">
      <div className="space-y-12">
        
        {/* Category 1: Data Visualizations */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Data Visualizations</h2>
            <p className="text-muted-foreground">Charts, graphs, and interactive visualizations for analytical use cases</p>
          </div>
          <Separator />

          {/* Line Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Line Chart</CardTitle>
              <CardDescription>Display trends over time with multiple data series</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={lineChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} />
                  <Line type="monotone" dataKey="expenses" stroke="hsl(var(--destructive))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Area Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Area Chart</CardTitle>
              <CardDescription>Show cumulative values over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={lineChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="expenses" stackId="1" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive))" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Bar Chart (Vertical)</CardTitle>
              <CardDescription>Compare values across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Pie Chart</CardTitle>
              <CardDescription>Show proportional data distribution</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieChartData} cx="50%" cy="50%" labelLine={false} label outerRadius={100} fill="hsl(var(--primary))" dataKey="value">
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Radar Chart */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Radar Chart</h3>
            <SkillsRadarCard data={sampleSkillsData} />
          </div>

          {/* Radial Charts */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Radial Charts</h3>
            
            {/* Single Series Radial Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Radial Chart (Single Series)</CardTitle>
                <CardDescription>Circular progress indicator showing completion level</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={300}>
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="60%" 
                    outerRadius="90%" 
                    data={singleRadialData}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar
                      background
                      dataKey="value"
                      cornerRadius={10}
                      label={{ position: 'center', fill: 'hsl(var(--foreground))', fontSize: 32, fontWeight: 'bold' }}
                    />
                    <text x="50%" y="60%" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize={14}>
                      Completion
                    </text>
                  </RadialBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Multi Series Radial Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Radial Chart (Multi Series)</CardTitle>
                <CardDescription>Compare multiple metrics in circular format</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={350}>
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="20%" 
                    outerRadius="90%" 
                    data={radialChartData}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar
                      background
                      dataKey="value"
                      cornerRadius={10}
                      label={{ position: 'insideStart', fill: '#fff', fontSize: 12 }}
                    />
                    <Legend 
                      iconSize={10} 
                      layout="vertical" 
                      verticalAlign="middle" 
                      align="right"
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Radial Chart with Custom Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Radial Chart (Goal Progress)</CardTitle>
                <CardDescription>Track progress towards multiple goals</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={300}>
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="30%" 
                    outerRadius="100%" 
                    data={[
                      { name: 'Q1 Target', value: 85, fill: 'hsl(var(--chart-1))' },
                      { name: 'Q2 Target', value: 70, fill: 'hsl(var(--chart-2))' },
                      { name: 'Q3 Target', value: 55, fill: 'hsl(var(--chart-3))' },
                      { name: 'Q4 Target', value: 40, fill: 'hsl(var(--chart-4))' },
                    ]}
                    startAngle={90}
                    endAngle={450}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                    <RadialBar
                      background
                      dataKey="value"
                      cornerRadius={5}
                    />
                    <Legend 
                      iconSize={10} 
                      layout="horizontal" 
                      verticalAlign="bottom" 
                      align="center"
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* V2 Charts - New Thesys Components */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">V2 Charts (Thesys Components)</h3>
            
            {/* BarChartV2 Grouped */}
            <Card>
              <CardHeader>
                <CardTitle>Bar Chart V2 (Grouped)</CardTitle>
                <CardDescription>Multi-series comparison with grouped bars</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={[
                    { name: "Compute", AWS: 95, Azure: 88, GCP: 82 },
                    { name: "Storage", AWS: 90, Azure: 85, GCP: 80 },
                    { name: "Network", AWS: 85, Azure: 82, GCP: 78 }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="AWS" fill="hsl(var(--primary))" />
                    <Bar dataKey="Azure" fill="hsl(var(--chart-2))" />
                    <Bar dataKey="GCP" fill="hsl(var(--chart-3))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* PieChartV2 */}
            <Card>
              <CardHeader>
                <CardTitle>Pie Chart V2</CardTitle>
                <CardDescription>Category distribution visualization</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie 
                      data={[
                        { name: "SOC Compliance", value: 25, fill: "hsl(var(--primary))" },
                        { name: "Industry Standards", value: 30, fill: "hsl(var(--chart-2))" },
                        { name: "Government Certifications", value: 20, fill: "hsl(var(--chart-3))" },
                        { name: "Regional Compliance", value: 25, fill: "hsl(var(--chart-4))" }
                      ]}
                      cx="50%" 
                      cy="50%" 
                      labelLine={false} 
                      label 
                      outerRadius={100} 
                      dataKey="value"
                    />
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Horizontal Bar Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Horizontal Bar Chart</CardTitle>
                <CardDescription>Compare values with horizontal orientation</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart 
                    data={[
                      { category: "Microsoft Ecosystem", value: 85 },
                      { category: "Third-party Tools", value: 75 },
                      { category: "Open Source", value: 60 }
                    ]}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="category" type="category" />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Custom C1 Cards */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Custom C1 Cards</h3>
            <div className="grid gap-6">
              <ReportSummaryCard
                title="Q4 Cloud Infrastructure Report"
                summary="This comprehensive report analyzes the current cloud infrastructure landscape."
                sentimentScore={8.5}
              />
              <SentimentQuotesCard quotes={sampleSentimentQuotes} />
              <CostBreakdownCard items={sampleCostItems} total={65500} currency="$" />
              <PartnersCard partners={samplePartners} summary="Strategic partners for cloud transformation" />
            </div>
          </div>
        </section>

        {/* Category 2: Form Elements */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Form Elements</h2>
            <p className="text-muted-foreground">Input controls for collecting and validating user data</p>
          </div>
          <Separator />

          <Card>
            <CardHeader>
              <CardTitle>Input Fields</CardTitle>
              <CardDescription>Various text and number input types</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="text-input">Text Input</Label>
                  <Input id="text-input" placeholder="Enter text..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-input">Email Input</Label>
                  <Input id="email-input" type="email" placeholder="email@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="number-input">Number Input</Label>
                  <Input id="number-input" type="number" placeholder="100" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-input">Password Input</Label>
                  <Input id="password-input" type="password" placeholder="••••••••" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Textarea</CardTitle>
              <CardDescription>Multi-line text input</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="Enter detailed description..." rows={4} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Select Dropdown</CardTitle>
              <CardDescription>Choose from predefined options</CardDescription>
            </CardHeader>
            <CardContent>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select a cloud provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aws">Amazon Web Services</SelectItem>
                  <SelectItem value="azure">Microsoft Azure</SelectItem>
                  <SelectItem value="gcp">Google Cloud Platform</SelectItem>
                  <SelectItem value="oracle">Oracle Cloud</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Radio Group</CardTitle>
              <CardDescription>Select one option from a group</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup defaultValue="option-1">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="option-1" id="option-1" />
                  <Label htmlFor="option-1">Option 1</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="option-2" id="option-2" />
                  <Label htmlFor="option-2">Option 2</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="option-3" id="option-3" />
                  <Label htmlFor="option-3">Option 3</Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Checkbox</CardTitle>
              <CardDescription>Select multiple options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox id="check-1" />
                <Label htmlFor="check-1">Enable notifications</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="check-2" />
                <Label htmlFor="check-2">Enable analytics</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="check-3" />
                <Label htmlFor="check-3">Enable auto-save</Label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Slider</CardTitle>
              <CardDescription>Select a value from a range</CardDescription>
            </CardHeader>
            <CardContent>
              <Slider defaultValue={[50]} max={100} step={1} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Progress Bar</CardTitle>
              <CardDescription>Show task completion status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={33} />
              <Progress value={66} />
              <Progress value={100} />
            </CardContent>
          </Card>
        </section>

        {/* Category 3: Display Information */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Display Information</h2>
            <p className="text-muted-foreground">Components for presenting content, data, and messaging</p>
          </div>
          <Separator />

          <Card>
            <CardHeader>
              <CardTitle>Badges & Pills</CardTitle>
              <CardDescription>Label and categorize content</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="destructive">Destructive</Badge>
              <Badge variant="outline">Outline</Badge>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Alerts & Callouts</h3>
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>This is an informational message with important details.</AlertDescription>
            </Alert>

            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>Something went wrong. Please try again later.</AlertDescription>
            </Alert>

            <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-600">Success</AlertTitle>
              <AlertDescription className="text-green-600">Your changes have been saved successfully.</AlertDescription>
            </Alert>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Data Table</CardTitle>
              <CardDescription>Display structured tabular data</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cloud Provider</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead>Instance Type</TableHead>
                    <TableHead className="text-right">Monthly Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">AWS</TableCell>
                    <TableCell>us-east-1</TableCell>
                    <TableCell>t3.medium</TableCell>
                    <TableCell className="text-right">$30.37</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Azure</TableCell>
                    <TableCell>eastus</TableCell>
                    <TableCell>Standard_B2s</TableCell>
                    <TableCell className="text-right">$40.15</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">GCP</TableCell>
                    <TableCell>us-central1</TableCell>
                    <TableCell>e2-medium</TableCell>
                    <TableCell className="text-right">$33.52</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Accordion</CardTitle>
              <CardDescription>Collapsible content sections</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="item-1">
                  <AccordionTrigger>What is cloud computing?</AccordionTrigger>
                  <AccordionContent>
                    Cloud computing is the delivery of computing services over the internet, including servers, storage, databases, networking, software, and analytics.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>What are the benefits?</AccordionTrigger>
                  <AccordionContent>
                    Key benefits include cost savings, scalability, flexibility, disaster recovery, and automatic updates.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3">
                  <AccordionTrigger>Which providers are supported?</AccordionTrigger>
                  <AccordionContent>
                    We support all major cloud providers including AWS, Azure, Google Cloud, Oracle Cloud, and IBM Cloud.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tabs</CardTitle>
              <CardDescription>Organize content into separate views</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="features">Features</TabsTrigger>
                  <TabsTrigger value="pricing">Pricing</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Get a comprehensive view of your cloud infrastructure and spending across all providers.
                  </p>
                </TabsContent>
                <TabsContent value="features" className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Advanced analytics, cost optimization, security monitoring, and compliance tracking.
                  </p>
                </TabsContent>
                <TabsContent value="pricing" className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Flexible pricing plans starting from $99/month with enterprise options available.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* Category 4: Triggers & Actions */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Triggers & Actions</h2>
            <p className="text-muted-foreground">Buttons and interactive controls to drive user actions</p>
          </div>
          <Separator />

          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>Different button styles for various actions</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button>Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Button Sizes</CardTitle>
              <CardDescription>Various button sizes</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <Button size="sm">Small</Button>
              <Button size="default">Default</Button>
              <Button size="lg">Large</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Icon Buttons</CardTitle>
              <CardDescription>Buttons with icons for visual clarity</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button>
                <Upload className="mr-2 h-4 w-4" />
                Upload
              </Button>
              <Button variant="secondary">
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button variant="outline">
                <Share2 className="mr-2 h-4 w-4" />
                Share
              </Button>
              <Button variant="ghost">
                <Heart className="mr-2 h-4 w-4" />
                Like
              </Button>
              <Button variant="destructive">
                <Star className="mr-2 h-4 w-4" />
                Favorite
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Switch</CardTitle>
              <CardDescription>Toggle between on/off states</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="switch-1">Enable notifications</Label>
                <Switch id="switch-1" />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="switch-2">Auto-save drafts</Label>
                <Switch id="switch-2" />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="switch-3">Dark mode</Label>
                <Switch id="switch-3" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Toggle Group</CardTitle>
              <CardDescription>Select one or multiple options from a group</CardDescription>
            </CardHeader>
            <CardContent>
              <ToggleGroup type="single" defaultValue="cloud">
                <ToggleGroupItem value="cloud">Cloud</ToggleGroupItem>
                <ToggleGroupItem value="on-premise">On-Premise</ToggleGroupItem>
                <ToggleGroupItem value="hybrid">Hybrid</ToggleGroupItem>
              </ToggleGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Button Groups</CardTitle>
              <CardDescription>Related actions grouped together</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button variant="outline">Left</Button>
              <Button variant="outline">Center</Button>
              <Button variant="outline">Right</Button>
            </CardContent>
          </Card>
        </section>

      </div>
    </DashboardPage>
  );
}

export default function ComponentShowcase() {
  return (
    <DashboardLayout>
      <ComponentShowcaseContent />
    </DashboardLayout>
  );
}
