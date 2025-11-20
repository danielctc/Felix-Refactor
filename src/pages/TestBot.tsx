import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { TestBotPanel } from "@/features/testing";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function TestBot() {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  useEffect(() => {
    const generateBackground = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("generate-starry-background");
        
        if (error) throw error;
        
        if (data?.imageUrl) {
          setBackgroundImage(data.imageUrl);
        }
      } catch (error) {
        console.error("Failed to generate background:", error);
      }
    };

    generateBackground();
  }, []);

  return (
    <DashboardLayout>
      <div 
        className="relative min-h-screen"
        style={backgroundImage ? {
          backgroundImage: `url(${backgroundImage})`,
          backgroundRepeat: 'repeat',
          backgroundSize: 'auto',
        } : undefined}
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
