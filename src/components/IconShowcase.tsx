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
    category: "Optimization",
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Technology Stack Overview</CardTitle>
          <p className="text-sm text-muted-foreground">
            Comprehensive visualization of your technology infrastructure and capabilities
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-6">
            {categories.map((category) => (
              <Badge key={category} variant="secondary">
                {category}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {iconData.map((item, index) => (
          <Card key={index} className="group hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                  {item.icon}
                </div>
                <Badge variant="outline" className="text-xs">
                  {item.category}
                </Badge>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-sm leading-tight">{item.label}</h3>
                <p className="text-xs text-muted-foreground">{item.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stack Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Total Technologies</p>
              <p className="text-3xl font-bold">{iconData.length}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Categories</p>
              <p className="text-3xl font-bold">{categories.length}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Infrastructure</p>
              <p className="text-3xl font-bold">
                {iconData.filter((item) => item.category === "Infrastructure").length}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Security</p>
              <p className="text-3xl font-bold">
                {iconData.filter((item) => item.category === "Security").length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
