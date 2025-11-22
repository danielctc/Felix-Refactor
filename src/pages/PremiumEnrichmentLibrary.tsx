import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, Package, GraduationCap, Lightbulb } from "lucide-react";

type EnrichmentTemplate = {
  id: string;
  category: string;
  name: string;
  description: string;
  outputFields: string[];
  icon: React.ComponentType<any>;
  examples: string[];
};

const ENRICHMENT_TEMPLATES: EnrichmentTemplate[] = [
  // Company Data Enrichment
  {
    id: "find-cxos",
    category: "Company Data Enrichment",
    name: "Find CXOs",
    description: "Identify CEO, COO, and other C-level executives",
    outputFields: ["ceo_name", "coo_name", "cto_name", "cfo_name"],
    icon: Users,
    examples: ["UK SaaS companies with female CEOs", "Fintech startups with former Google CTOs"],
  },
  {
    id: "revenue-financials",
    category: "Company Data Enrichment",
    name: "Revenue and Financials",
    description: "Get annual revenue, funding raised, employee count, and last funding date",
    outputFields: ["annual_revenue", "funding_raised", "employee_count", "last_funding_date"],
    icon: Building2,
    examples: ["AI companies with >$10M revenue", "Series B companies in healthcare"],
  },
  {
    id: "offices-contacts",
    category: "Company Data Enrichment",
    name: "Offices and Contacts",
    description: "Find headquarters address, office locations, contact email, and phone number",
    outputFields: ["headquarters_address", "office_locations", "contact_email", "phone_number"],
    icon: Building2,
    examples: ["Companies with offices in both US and EU", "Startups in London tech hubs"],
  },
  
  // Person & Contact Enrichment
  {
    id: "find-contact-info",
    category: "Person & Contact Enrichment",
    name: "Find Contact Information",
    description: "Get email, LinkedIn URL, and social handles",
    outputFields: ["email", "linkedin_url", "x_handle"],
    icon: Users,
    examples: ["VPs of Sales at enterprise SaaS companies", "Marketing Directors in fintech"],
  },
  {
    id: "professional-background",
    category: "Person & Contact Enrichment",
    name: "Professional Background",
    description: "Extract job title, years of experience, education, and previous companies",
    outputFields: ["job_title", "years_of_experience", "education", "previous_companies"],
    icon: Users,
    examples: ["Product managers with 10+ years experience", "Engineers from FAANG companies"],
  },
  
  // Product & Market Research
  {
    id: "pricing-availability",
    category: "Product & Market Research",
    name: "Pricing and Availability",
    description: "Get current price, availability status, and retailer information",
    outputFields: ["current_price", "availability", "retailers"],
    icon: Package,
    examples: ["AI tools with freemium pricing", "B2B software with annual contracts"],
  },
  {
    id: "competitor-analysis",
    category: "Product & Market Research",
    name: "Competitor Analysis",
    description: "Identify main competitors, market position, and unique selling points",
    outputFields: ["main_competitors", "market_position", "unique_selling_points"],
    icon: Package,
    examples: ["CRM competitors to Salesforce", "Project management tool alternatives"],
  },
  
  // Academic Research
  {
    id: "citations-impact",
    category: "Academic Research",
    name: "Find Citations & Impact Factor",
    description: "Get citation count, h-index, impact factor, and publication year",
    outputFields: ["citation_count", "h_index", "impact_factor", "publication_year"],
    icon: GraduationCap,
    examples: ["Most cited AI papers from 2023", "High-impact climate research"],
  },
  {
    id: "research-area-keywords",
    category: "Academic Research",
    name: "Research Area & Keywords",
    description: "Extract research area, keywords, abstract, and DOI",
    outputFields: ["research_area", "keywords", "abstract", "doi"],
    icon: GraduationCap,
    examples: ["Machine learning papers on transformers", "Biotech research on CRISPR"],
  },
];

const categories = Array.from(new Set(ENRICHMENT_TEMPLATES.map(t => t.category)));

export default function PremiumEnrichmentLibrary() {
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]);
  const navigate = useNavigate();

  const filteredTemplates = ENRICHMENT_TEMPLATES.filter(t => t.category === selectedCategory);

  const handleUseTemplate = (template: EnrichmentTemplate) => {
    navigate('/premium/lead-enrichment', { 
      state: { 
        template: {
          name: template.name,
          description: template.description,
          outputFields: template.outputFields,
          category: template.category
        }
      } 
    });
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Enrichment Library"
        description="Choose from pre-built enrichment templates. Use example datasets or bring your own data to get started quickly."
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Prospects", href: "/premium/prospects" },
          { label: "Enrichment Library" },
        ]}
      >
        <div className="space-y-6">
          {/* Info Alert */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Lightbulb className="h-5 w-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium mb-1">How it works</p>
                  <p className="text-sm text-muted-foreground">
                    Select a template, define your search criteria, and get back a structured table with the exact fields you need. 
                    Each field is enriched with citations and verification checks.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                onClick={() => setSelectedCategory(category)}
                size="sm"
              >
                {category}
              </Button>
            ))}
          </div>

          {/* Templates Grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {filteredTemplates.map((template) => {
              const Icon = template.icon;
              return (
                <Card key={template.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-base mb-1">{template.name}</CardTitle>
                          <CardDescription className="text-xs">{template.description}</CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Output Fields */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Outputs will have:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {template.outputFields.map((field) => (
                          <Badge key={field} variant="secondary" className="text-xs font-mono">
                            {field}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Examples */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Example queries:</p>
                      <ul className="space-y-1">
                        {template.examples.map((example, idx) => (
                          <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>{example}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button className="w-full" size="sm" onClick={() => handleUseTemplate(template)}>
                      Use Template
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
