import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { PartnersSearch } from "@/features/partners";
import "@/styles/landing.css";

export default function PartnersDirectory() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Partner Directory"
        description="Explore our network of technology partners and service providers."
        breadcrumbs={[
          { label: "Home", href: "/my-reports" },
          { label: "Partners" },
        ]}
      >
        <PartnersSearch />
      </DashboardPage>
    </DashboardLayout>
  );
}
