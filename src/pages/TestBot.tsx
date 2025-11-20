import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { TestBotPanel } from "@/features/testing";
import backgroundImage from "@/assets/test-bot-background.png";

export default function TestBot() {
  return (
    <DashboardLayout>
      <div 
        className="relative min-h-screen"
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundRepeat: 'repeat',
          backgroundSize: 'auto',
        }}
      >
        <DashboardPage
          title="Test Bot"
          description="Automated testing for wizard report generation"
        >
          <TestBotPanel />
        </DashboardPage>
      </div>
    </DashboardLayout>
  );
}
