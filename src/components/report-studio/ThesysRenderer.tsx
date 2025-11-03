import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import * as Icons from "lucide-react";
import ReactMarkdown from "react-markdown";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";

interface ThesysComponent {
  component: string;
  props?: Record<string, any>;
}

interface ThesysRendererProps {
  data: {
    component: ThesysComponent;
  };
}

function getIconComponent(iconName?: string): React.ComponentType<any> | null {
  if (!iconName) return null;
  const iconKey = iconName.split('-').map((word, i) => 
    i === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
  ).join('');
  const IconComponent = (Icons as any)[iconKey];
  return IconComponent || Icons.HelpCircle;
}

function renderComponent(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { component, props = {} } = comp;

  switch (component) {
    case 'Card':
      return (
        <Card key={key} className="overflow-hidden border-border/50 shadow-lg">
          {props.children?.map((child: ThesysComponent, i: number) => 
            renderComponent(child, `${key}-child-${i}`)
          )}
        </Card>
      );

    case 'CardHeader':
      return (
        <CardHeader key={key} className="bg-gradient-to-r from-primary/5 to-accent/5 border-b">
          {props.title && <CardTitle className="text-2xl">{props.title}</CardTitle>}
          {props.subtitle && <CardDescription className="text-base mt-2">{props.subtitle}</CardDescription>}
        </CardHeader>
      );

    case 'Header':
      return (
        <CardHeader key={key} className="bg-gradient-to-r from-primary/5 to-accent/5 border-b">
          {props.title && <CardTitle className="text-2xl">{props.title}</CardTitle>}
          {props.subtitle && <CardDescription className="text-base mt-2">{props.subtitle}</CardDescription>}
        </CardHeader>
      );

    case 'MiniCardBlock':
      return (
        <div key={key} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
          {props.children?.map((child: ThesysComponent, i: number) => 
            renderComponent(child, `${key}-mini-${i}`)
          )}
        </div>
      );

    case 'MiniCard':
      const MiniIconComponent = props.icon?.name ? getIconComponent(props.icon.name) : null;
      // Handle lhs/rhs format (newer format with nested components)
      if (props.lhs || props.rhs) {
        return (
          <Card key={key} className="p-4">
            <div className="grid grid-cols-2 gap-4">
              {props.lhs && (
                <div className="space-y-2">
                  {renderComponent(props.lhs, `${key}-lhs`)}
                </div>
              )}
              {props.rhs && (
                <div className="space-y-2">
                  {renderComponent(props.rhs, `${key}-rhs`)}
                </div>
              )}
            </div>
          </Card>
        );
      }
      // Legacy format with direct props
      return (
        <Card key={key} className="p-4">
          <div className="flex items-start gap-3">
            {MiniIconComponent && (
              <div className="p-2 rounded-lg bg-primary/10">
                <MiniIconComponent className="h-5 w-5 text-primary" />
              </div>
            )}
            <div className="flex-1">
              {props.title && <h4 className="font-semibold mb-1">{props.title}</h4>}
              {props.text && <p className="text-sm text-muted-foreground">{props.text}</p>}
              {props.value && <p className="text-2xl font-bold mt-2">{props.value}</p>}
            </div>
          </div>
        </Card>
      );

    case 'Tabs':
      return (
        <Tabs key={key} defaultValue={props.children?.[0]?.value} className="w-full">
          <TabsList className="grid w-full grid-cols-3 gap-2 bg-muted/50 p-2">
            {props.children?.map((tab: any) => {
              const IconComponent = tab.trigger?.icon?.props?.name ? getIconComponent(tab.trigger.icon.props.name) : null;
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-2">
                  {IconComponent && <IconComponent className="h-4 w-4" />}
                  {tab.trigger?.text}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {props.children?.map((tab: any) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-6 space-y-4">
              {tab.content?.map((content: ThesysComponent, i: number) => 
                renderComponent(content, `${key}-tab-${tab.value}-${i}`)
              )}
            </TabsContent>
          ))}
        </Tabs>
      );

    case 'TextContent':
      return (
        <div key={key} className="prose prose-slate dark:prose-invert max-w-none">
          <ReactMarkdown>{props.textMarkdown || ''}</ReactMarkdown>
        </div>
      );

    case 'Accordion':
      return (
        <Accordion key={key} type="single" collapsible className="w-full">
          {props.children?.map((item: any, i: number) => (
            <AccordionItem key={item.value || i} value={item.value || `item-${i}`} className="border-border/50">
              <AccordionTrigger className="hover:no-underline hover:bg-muted/50 px-4 rounded-lg transition-colors">
                <div className="flex items-center gap-2">
                  {item.trigger?.icon?.props?.name && (() => {
                    const IconComponent = getIconComponent(item.trigger.icon.props.name);
                    return IconComponent ? <IconComponent className="h-5 w-5 text-primary" /> : null;
                  })()}
                  <span className="font-semibold">{item.trigger?.text}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pt-4">
                {item.content?.map((content: ThesysComponent, j: number) => 
                  renderComponent(content, `${key}-accordion-${i}-${j}`)
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      );

    case 'TagBlock':
      return (
        <div key={key} className="flex flex-wrap gap-2">
          {props.children?.map((tag: any, i: number) => {
            const IconComponent = tag.iconName ? getIconComponent(tag.iconName) : null;
            return (
              <Badge key={i} variant="secondary" className="px-4 py-2 text-sm flex items-center gap-2">
                {IconComponent && <IconComponent className="h-4 w-4" />}
                {tag.text}
              </Badge>
            );
          })}
        </div>
      );

    case 'Callout':
      const variant = props.variant === 'info' ? 'default' : 'destructive';
      return (
        <Alert key={key} variant={variant} className="border-2">
          <AlertTitle className="text-lg font-semibold">{props.title}</AlertTitle>
          <AlertDescription className="mt-2">{props.description}</AlertDescription>
        </Alert>
      );

    case 'BarChart':
      return (
        <Card key={key}>
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={props.data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={props.xKey || "name"} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey={props.yKey || "value"} fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'LineChart':
      return (
        <Card key={key}>
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={props.data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={props.xKey || "name"} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey={props.yKey || "value"} stroke="hsl(var(--primary))" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'PieChart':
      const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];
      return (
        <Card key={key}>
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={props.data}
                  dataKey={props.valueKey || "value"}
                  nameKey={props.nameKey || "name"}
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  label
                >
                  {props.data?.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'RadarChart':
      return (
        <Card key={key}>
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={props.data}>
                <PolarGrid />
                <PolarAngleAxis dataKey={props.angleKey || "name"} />
                <PolarRadiusAxis />
                <Tooltip />
                <Radar
                  name={props.radarName || "Value"}
                  dataKey={props.valueKey || "value"}
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.6}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'AreaChart':
      return (
        <Card key={key}>
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={props.data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={props.xKey || "name"} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey={props.yKey || "value"}
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'BarChartV2':
    case 'RadarChartV2':
    case 'PieChartV2':
      return renderV2Chart(comp, key);

    case 'SectionBlock':
      return (
        <div key={key} className="space-y-4">
          {props.sections?.map((section: any, i: number) => (
            <Accordion key={`section-${i}`} type="single" collapsible>
              <AccordionItem value={section.value}>
                <AccordionTrigger className="text-lg font-semibold">
                  {section.trigger}
                </AccordionTrigger>
                <AccordionContent className="space-y-4">
                  {section.content?.map((content: ThesysComponent, j: number) =>
                    renderComponent(content, `${key}-section-${i}-${j}`)
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ))}
        </div>
      );

    case 'InlineHeader':
      return (
        <div key={key} className="mb-4">
          <h3 className="text-xl font-semibold">{props.heading}</h3>
        </div>
      );

    case 'ProfileTile':
      const ProfileIconComponent = props.child?.props?.name ? getIconComponent(props.child.props.name) : null;
      return (
        <div key={key} className="flex items-center gap-3">
          {ProfileIconComponent && (
            <div className="p-2 rounded-lg bg-primary/10">
              <ProfileIconComponent className="h-6 w-6 text-primary" />
            </div>
          )}
          <div>
            <h4 className="font-semibold">{props.title}</h4>
            {props.label && <p className="text-sm text-muted-foreground">{props.label}</p>}
          </div>
        </div>
      );

    case 'Stats':
      return (
        <div key={key} className="text-right">
          <div className="text-2xl font-bold">{props.number}</div>
          {props.label && <p className="text-sm text-muted-foreground">{props.label}</p>}
        </div>
      );

    case 'List':
      return (
        <div key={key} className="space-y-3">
          {props.items?.map((item: any, i: number) => {
            const ListIconComponent = item.iconName ? getIconComponent(item.iconName) : null;
            return (
              <div key={i} className="flex gap-3 p-4 rounded-lg bg-muted/50">
                {ListIconComponent && <ListIconComponent className="h-5 w-5 text-primary mt-0.5" />}
                <div>
                  <h4 className="font-semibold">{item.title}</h4>
                  {item.subtitle && <p className="text-sm text-muted-foreground mt-1">{item.subtitle}</p>}
                </div>
              </div>
            );
          })}
        </div>
      );

    case 'CalloutV2':
      const calloutVariant = props.variant === 'info' ? 'default' : 'destructive';
      return (
        <Alert key={key} variant={calloutVariant} className="border-2">
          <AlertTitle className="text-lg font-semibold">{props.title}</AlertTitle>
          <AlertDescription className="mt-2">{props.description}</AlertDescription>
        </Alert>
      );

    case 'SingleStackedBarChart':
      return (
        <Card key={key}>
          <CardContent className="h-[300px] pt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={props.chartData?.data} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="category" type="category" />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'DataTile':
      const TileIconComponent = props.child?.props?.name ? getIconComponent(props.child.props.name) : null;
      return (
        <div key={key} className="space-y-2">
          <div className="flex items-center gap-2">
            {TileIconComponent && (
              <div className="p-1.5 rounded-lg bg-primary/10">
                <TileIconComponent className="h-4 w-4 text-primary" />
              </div>
            )}
            <span className="text-3xl font-bold">{props.amount}</span>
          </div>
          {props.description && (
            <p className="text-sm text-muted-foreground">{props.description}</p>
          )}
        </div>
      );

    case 'Stats':
      return (
        <div key={key} className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">{props.label}</p>
          <p className="text-2xl font-semibold">{props.number}</p>
        </div>
      );

    case 'InlineHeader':
      return (
        <div key={key} className="space-y-2 mb-4">
          {props.heading && <h3 className="text-xl font-semibold">{props.heading}</h3>}
          {props.description && <p className="text-sm text-muted-foreground">{props.description}</p>}
        </div>
      );

    case 'TextContent':
      return (
        <div key={key} className="prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown>{props.textMarkdown || ''}</ReactMarkdown>
        </div>
      );

    case 'TagBlock':
      return (
        <div key={key} className="flex flex-wrap gap-2">
          {props.children?.map((tag: any, i: number) => {
            const TagIcon = tag.iconName ? getIconComponent(tag.iconName) : null;
            return (
              <Badge key={i} variant="secondary" className="gap-1.5">
                {TagIcon && <TagIcon className="h-3 w-3" />}
                {tag.text}
              </Badge>
            );
          })}
        </div>
      );

    case 'SectionBlock':
      return (
        <Accordion key={key} type="single" collapsible className="w-full">
          {props.sections?.map((section: any, i: number) => (
            <AccordionItem key={section.value || i} value={section.value || `section-${i}`}>
              <AccordionTrigger className="text-lg font-semibold">
                {section.trigger}
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                {section.content?.map((contentItem: ThesysComponent, j: number) =>
                  renderComponent(contentItem, `${key}-section-${i}-content-${j}`)
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      );

    case 'LineChartV2':
      return renderV2LineChart(comp, key);

    default:
      return null;
  }
}

function renderV2LineChart(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { props = {} } = comp;
  const chartData = props.chartData?.data;
  
  if (!chartData) return null;

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];
  
  // Transform data for LineChart
  const transformedData = chartData.labels?.map((label: string, i: number) => {
    const dataPoint: any = { name: label };
    chartData.series?.forEach((series: any) => {
      dataPoint[series.category] = series.values?.[i];
    });
    return dataPoint;
  }) || [];

  return (
    <Card key={key}>
      {props.chartData?.header && renderComponent(props.chartData.header, `${key}-header`)}
      <CardContent className="h-[400px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={transformedData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" label={{ value: props.xAxisLabel, position: 'insideBottom', offset: -5 }} />
            <YAxis label={{ value: props.yAxisLabel, angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            {chartData.series?.map((series: any, i: number) => (
              <Line
                key={series.category}
                type="monotone"
                dataKey={series.category}
                stroke={COLORS[i % COLORS.length]}
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function renderV2Chart(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { component, props = {} } = comp;
  const chartData = props.chartData?.data;

  if (!chartData) return null;

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  switch (component) {
    case 'BarChartV2':
      const isGrouped = props.variant === 'grouped';
      return (
        <Card key={key}>
          {props.title && (
            <CardHeader>
              <CardTitle>{props.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={transformV2Data(chartData)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" label={{ value: props.xAxisLabel, position: 'insideBottom', offset: -5 }} />
                <YAxis label={{ value: props.yAxisLabel, angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                {chartData.series?.map((series: any, i: number) => (
                  <Bar
                    key={series.category}
                    dataKey={series.category}
                    fill={COLORS[i % COLORS.length]}
                    stackId={isGrouped ? undefined : "stack"}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'RadarChartV2':
      return (
        <Card key={key}>
          {props.title && (
            <CardHeader>
              <CardTitle>{props.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={transformV2Data(chartData)}>
                <PolarGrid />
                <PolarAngleAxis dataKey="name" />
                <PolarRadiusAxis />
                <Tooltip />
                <Legend />
                {chartData.series?.map((series: any, i: number) => (
                  <Radar
                    key={series.category}
                    name={series.category}
                    dataKey={series.category}
                    stroke={COLORS[i % COLORS.length]}
                    fill={COLORS[i % COLORS.length]}
                    fillOpacity={0.6}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'PieChartV2':
      const pieData = chartData.map((item: any, i: number) => ({
        name: item.category,
        value: item.value,
        fill: COLORS[i % COLORS.length]
      }));
      return (
        <Card key={key}>
          {props.title && (
            <CardHeader>
              <CardTitle>{props.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  label
                >
                  {pieData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    default:
      return null;
  }
}

function transformV2Data(chartData: any) {
  if (!chartData.labels || !chartData.series) return [];
  
  return chartData.labels.map((label: string, i: number) => {
    const dataPoint: any = { name: label };
    chartData.series.forEach((series: any) => {
      dataPoint[series.category] = series.values[i];
    });
    return dataPoint;
  });
}

export function ThesysRenderer({ data }: ThesysRendererProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {renderComponent(data.component, 'root')}
    </div>
  );
}
