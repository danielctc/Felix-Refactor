import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { PartnersSearch } from "@/features/partners";

export default function PartnersDirectory() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Partner Directory"
        description="Explore our network of technology partners and service providers."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Partners" },
        ]}
      >
        <PartnersSearch />
      </DashboardPage>
    </DashboardLayout>
  );
}
