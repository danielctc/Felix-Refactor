import { Cpu, Users, GitCompare, Building2, Shield, Cloud, Cog, BookOpen, LucideIcon } from "lucide-react";

export interface ReportTypeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

export interface ReportTypeGradients {
  card: string;
  hero: string;
  subtle: string;
}

export interface ReportTypeImagery {
  pattern: 'grid' | 'dots' | 'geometric' | 'waves' | 'split';
  style: 'tech' | 'organic' | 'minimal' | 'corporate';
}

export interface ReportTypeIdentity {
  id: string;
  name: string;
  colors: {
    light: ReportTypeColors;
    dark: ReportTypeColors;
  };
  gradients: {
    light: ReportTypeGradients;
    dark: ReportTypeGradients;
  };
  icon: LucideIcon;
  imagery: ReportTypeImagery;
}

export const REPORT_TYPE_IDENTITIES: Record<string, ReportTypeIdentity> = {
  technology: {
    id: 'technology',
    name: 'Technology',
    colors: {
      light: {
        primary: '199 89% 48%',      // Electric cyan
        secondary: '217 91% 60%',    // Bright blue
        accent: '189 100% 55%',      // Cyan accent
        background: '197 71% 97%',   // Very light cyan
      },
      dark: {
        primary: '199 89% 48%',
        secondary: '217 91% 45%',
        accent: '189 100% 45%',
        background: '217 33% 17%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(199 89% 48% / 0.15) 0%, hsl(217 91% 60% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(199 89% 48%) 0%, hsl(217 91% 60%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(197 71% 97%) 0%, hsl(197 71% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(199 89% 48% / 0.2) 0%, hsl(217 91% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(199 89% 48%) 0%, hsl(217 91% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(217 33% 17%) 0%, hsl(217 33% 20%) 100%)',
      },
    },
    icon: Cpu,
    imagery: {
      pattern: 'grid',
      style: 'tech',
    },
  },
  practice: {
    id: 'practice',
    name: 'Practice',
    colors: {
      light: {
        primary: '25 95% 53%',       // Vibrant orange
        secondary: '38 92% 50%',     // Warm orange/yellow
        accent: '45 100% 51%',       // Bright yellow
        background: '33 100% 97%',   // Very light orange
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: Users,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
  comparison: {
    id: 'comparison',
    name: 'Comparison',
    colors: {
      light: {
        primary: '280 85% 60%',      // Purple
        secondary: '300 80% 65%',    // Magenta
        accent: '320 75% 60%',       // Pink accent
        background: '280 70% 97%',   // Very light purple
      },
      dark: {
        primary: '280 85% 60%',
        secondary: '300 80% 55%',
        accent: '320 75% 50%',
        background: '280 40% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(280 85% 60% / 0.15) 0%, hsl(300 80% 65% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(280 85% 60%) 0%, hsl(300 80% 65%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(280 70% 97%) 0%, hsl(280 70% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(280 85% 60% / 0.2) 0%, hsl(300 80% 55% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(280 85% 60%) 0%, hsl(300 80% 55%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(280 40% 15%) 0%, hsl(280 40% 18%) 100%)',
      },
    },
    icon: GitCompare,
    imagery: {
      pattern: 'split',
      style: 'minimal',
    },
  },
  vendor: {
    id: 'vendor',
    name: 'Vendor',
    colors: {
      light: {
        primary: '142 71% 45%',      // Professional green
        secondary: '160 60% 50%',    // Teal
        accent: '170 70% 55%',       // Light teal accent
        background: '142 60% 97%',   // Very light green
      },
      dark: {
        primary: '142 71% 45%',
        secondary: '160 60% 40%',
        accent: '170 70% 45%',
        background: '142 40% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(142 71% 45% / 0.15) 0%, hsl(160 60% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(142 71% 45%) 0%, hsl(160 60% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(142 60% 97%) 0%, hsl(142 60% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(142 71% 45% / 0.2) 0%, hsl(160 60% 40% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(142 71% 45%) 0%, hsl(160 60% 40%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(142 40% 15%) 0%, hsl(142 40% 18%) 100%)',
      },
    },
    icon: Building2,
    imagery: {
      pattern: 'geometric',
      style: 'corporate',
    },
  },
  // Practice subtypes
  'practice-agile': {
    id: 'practice-agile',
    name: 'Agile Transformation',
    colors: {
      light: {
        primary: '25 95% 53%',
        secondary: '38 92% 50%',
        accent: '45 100% 51%',
        background: '33 100% 97%',
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: Users,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
  'practice-devops': {
    id: 'practice-devops',
    name: 'DevOps & CI/CD',
    colors: {
      light: {
        primary: '25 95% 53%',
        secondary: '38 92% 50%',
        accent: '45 100% 51%',
        background: '33 100% 97%',
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: Cog,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
  'practice-security': {
    id: 'practice-security',
    name: 'Security & Compliance',
    colors: {
      light: {
        primary: '25 95% 53%',
        secondary: '38 92% 50%',
        accent: '45 100% 51%',
        background: '33 100% 97%',
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: Shield,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
  'practice-cloud': {
    id: 'practice-cloud',
    name: 'Cloud Strategy',
    colors: {
      light: {
        primary: '25 95% 53%',
        secondary: '38 92% 50%',
        accent: '45 100% 51%',
        background: '33 100% 97%',
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: Cloud,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
  'practice-data': {
    id: 'practice-data',
    name: 'Data & Analytics',
    colors: {
      light: {
        primary: '25 95% 53%',
        secondary: '38 92% 50%',
        accent: '45 100% 51%',
        background: '33 100% 97%',
      },
      dark: {
        primary: '25 95% 53%',
        secondary: '38 92% 45%',
        accent: '45 100% 45%',
        background: '25 50% 15%',
      },
    },
    gradients: {
      light: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.15) 0%, hsl(38 92% 50% / 0.15) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 50%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(33 100% 97%) 0%, hsl(33 100% 95%) 100%)',
      },
      dark: {
        card: 'linear-gradient(135deg, hsl(25 95% 53% / 0.2) 0%, hsl(38 92% 45% / 0.2) 100%)',
        hero: 'linear-gradient(135deg, hsl(25 95% 53%) 0%, hsl(38 92% 45%) 100%)',
        subtle: 'linear-gradient(180deg, hsl(25 50% 15%) 0%, hsl(25 50% 18%) 100%)',
      },
    },
    icon: BookOpen,
    imagery: {
      pattern: 'dots',
      style: 'organic',
    },
  },
};

// Helper to get identity by type, with fallback
export function getReportTypeIdentity(type: string): ReportTypeIdentity {
  return REPORT_TYPE_IDENTITIES[type] || REPORT_TYPE_IDENTITIES.technology;
}

// Helper to extract base type from practice subtypes
export function getBaseReportType(type: string): string {
  if (type.startsWith('practice-')) {
    return 'practice';
  }
  return type;
}
