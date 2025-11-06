import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Cloud,
  Database,
  Globe,
  Lock,
  Zap,
  Code,
  Smartphone,
  Cpu,
  Server,
  Shield,
  Layers,
  GitBranch,
  Activity,
  BarChart3,
  Users,
  Settings,
  Package,
  Terminal,
  Blocks,
  Workflow,
  Brain,
  Sparkles,
  Network,
  HardDrive,
} from "lucide-react";

interface IconItem {
  icon: React.ReactNode;
  label: string;
  category: string;
  description: string;
}

const iconData: IconItem[] = [
  {
    icon: <Cloud className="h-8 w-8" />,
    label: "Cloud Infrastructure",
    category: "Infrastructure",
    description: "Scalable cloud computing resources",
  },
  {
    icon: <Database className="h-8 w-8" />,
    label: "Database Systems",
    category: "Data",
    description: "Robust data storage solutions",
  },
  {
    icon: <Globe className="h-8 w-8" />,
    label: "Web Services",
    category: "Frontend",
    description: "Global web application delivery",
  },
  {
    icon: <Lock className="h-8 w-8" />,
    label: "Security",
    category: "Security",
    description: "Advanced security protocols",
  },
  {
    icon: <Zap className="h-8 w-8" />,
    label: "Performance",
    category: "Optimisation",
    description: "High-speed processing capabilities",
  },
  {
    icon: <Code className="h-8 w-8" />,
    label: "Development",
    category: "Engineering",
    description: "Modern development frameworks",
  },
  {
    icon: <Smartphone className="h-8 w-8" />,
    label: "Mobile",
    category: "Frontend",
    description: "Cross-platform mobile solutions",
  },
  {
    icon: <Cpu className="h-8 w-8" />,
    label: "Computing",
    category: "Infrastructure",
    description: "Advanced processing units",
  },
  {
    icon: <Server className="h-8 w-8" />,
    label: "Server",
    category: "Backend",
    description: "Enterprise server infrastructure",
  },
  {
    icon: <Shield className="h-8 w-8" />,
    label: "Protection",
    category: "Security",
    description: "Threat detection and prevention",
  },
  {
    icon: <Layers className="h-8 w-8" />,
    label: "Microservices",
    category: "Architecture",
    description: "Modular service architecture",
  },
  {
    icon: <GitBranch className="h-8 w-8" />,
    label: "Version Control",
    category: "Engineering",
    description: "Source code management",
  },
  {
    icon: <Activity className="h-8 w-8" />,
    label: "Monitoring",
    category: "Operations",
    description: "Real-time system monitoring",
  },
  {
    icon: <BarChart3 className="h-8 w-8" />,
    label: "Analytics",
    category: "Data",
    description: "Business intelligence tools",
  },
  {
    icon: <Users className="h-8 w-8" />,
    label: "Collaboration",
    category: "Operations",
    description: "Team collaboration platforms",
  },
  {
    icon: <Settings className="h-8 w-8" />,
    label: "Configuration",
    category: "Operations",
    description: "System configuration management",
  },
  {
    icon: <Package className="h-8 w-8" />,
    label: "Dependencies",
    category: "Engineering",
    description: "Package management systems",
  },
  {
    icon: <Terminal className="h-8 w-8" />,
    label: "CLI Tools",
    category: "Engineering",
    description: "Command-line interfaces",
  },
  {
    icon: <Blocks className="h-8 w-8" />,
    label: "Components",
    category: "Frontend",
    description: "Reusable UI components",
  },
  {
    icon: <Workflow className="h-8 w-8" />,
    label: "Automation",
    category: "Operations",
    description: "Workflow automation systems",
  },
  {
    icon: <Brain className="h-8 w-8" />,
    label: "AI/ML",
    category: "Intelligence",
    description: "Machine learning capabilities",
  },
  {
    icon: <Sparkles className="h-8 w-8" />,
    label: "Innovation",
    category: "Strategy",
    description: "Cutting-edge technologies",
  },
  {
    icon: <Network className="h-8 w-8" />,
    label: "Networking",
    category: "Infrastructure",
    description: "Network infrastructure",
  },
  {
    icon: <HardDrive className="h-8 w-8" />,
    label: "Storage",
    category: "Data",
    description: "Persistent storage solutions",
  },
];

const categories = Array.from(new Set(iconData.map((item) => item.category)));

export function IconShowcase() {
  return (
    <div className="space-y-8">
      <Card className="border-2 shadow-lg">
        <CardHeader className="space-y-4">
          <div className="space-y-2">
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Technology Stack Overview
            </CardTitle>
            <p className="text-muted-foreground">
              Comprehensive visualization of your technology infrastructure and capabilities
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((category) => (
              <Badge 
                key={category} 
                variant="secondary" 
                className="px-3 py-1.5 text-xs font-medium hover:bg-primary hover:text-primary-foreground transition-colors cursor-default"
              >
                {category}
              </Badge>
            ))}
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {iconData.map((item, index) => (
          <Card 
            key={index} 
            className="group relative overflow-hidden border-2 hover:border-primary/50 hover:shadow-xl transition-all duration-500 hover:-translate-y-1"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardContent className="relative p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative p-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 text-primary group-hover:from-primary group-hover:to-primary/80 group-hover:text-primary-foreground group-hover:shadow-lg transition-all duration-500 group-hover:scale-110">
                    {item.icon}
                  </div>
                </div>
                <Badge 
                  variant="outline" 
                  className="text-xs font-medium border-2 group-hover:border-primary group-hover:bg-primary/10 transition-colors duration-300"
                >
                  {item.category}
                </Badge>
              </div>
              <div className="space-y-2.5">
                <h3 className="font-bold text-base leading-tight group-hover:text-primary transition-colors duration-300">
                  {item.label}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-2 shadow-lg bg-gradient-to-br from-card to-muted/20">
        <CardHeader>
          <CardTitle className="text-2xl">Stack Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-4">
            <div className="space-y-3 p-4 rounded-lg bg-gradient-to-br from-primary/5 to-transparent border-2 border-primary/10">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Total Technologies
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-primary to-primary/70 bg-clip-text text-transparent">
                {iconData.length}
              </p>
            </div>
            <div className="space-y-3 p-4 rounded-lg bg-gradient-to-br from-info/5 to-transparent border-2 border-info/10">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Categories
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-info to-info/70 bg-clip-text text-transparent">
                {categories.length}
              </p>
            </div>
            <div className="space-y-3 p-4 rounded-lg bg-gradient-to-br from-success/5 to-transparent border-2 border-success/10">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Infrastructure
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-success to-success/70 bg-clip-text text-transparent">
                {iconData.filter((item) => item.category === "Infrastructure").length}
              </p>
            </div>
            <div className="space-y-3 p-4 rounded-lg bg-gradient-to-br from-warning/5 to-transparent border-2 border-warning/10">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Security
              </p>
              <p className="text-4xl font-bold bg-gradient-to-br from-warning to-warning/70 bg-clip-text text-transparent">
                {iconData.filter((item) => item.category === "Security").length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
