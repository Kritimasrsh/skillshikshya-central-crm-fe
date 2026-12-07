import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "@/App";
import { ThemedToaster } from "@/components/themed-toaster";
import { AuthProvider } from "@/context/auth";
import { loadClarity } from "@/lib/clarity";
import { applyTheme } from "@/lib/use-theme";
import "./index.css";

loadClarity();

// The theme picked in the header (index.html applies it before the page draws).
applyTheme();
// The dark mode from before the Orbit look; the new one has its own setting.
window.localStorage.removeItem("scc.theme");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
        <ThemedToaster />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
