import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { TestBotPanel } from "@/features/testing";

export default function TestBot() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Test Bot"
        description="Automated testing for wizard report generation"
      >
        <TestBotPanel />
      </DashboardPage>
    </DashboardLayout>
  );
}
