import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import * as Icons from "lucide-react";
import ReactMarkdown from "react-markdown";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar,
  AreaChart, Area, ComposedChart, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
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

    default:
      return null;
  }
}

export function ThesysRenderer({ data }: ThesysRendererProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {renderComponent(data.component, 'root')}
    </div>
  );
}
