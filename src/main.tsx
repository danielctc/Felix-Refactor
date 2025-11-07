import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { DesignSystemProvider } from "@/features/design-system/DesignSystemProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import "./index.css";

console.log("main.tsx: Starting app initialization");

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <DesignSystemProvider>
      <App />
    </DesignSystemProvider>
  </ErrorBoundary>
);
