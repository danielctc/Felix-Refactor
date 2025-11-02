import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { DesignSystemProvider } from "@/features/design-system/DesignSystemProvider";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <DesignSystemProvider>
    <App />
  </DesignSystemProvider>
);
