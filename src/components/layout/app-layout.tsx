import { useLayoutEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { WorkspaceSwitchOverlay } from "@/components/layout/workspace-switch-overlay";
import { LiveUpdates } from "@/components/live/live-updates";
import { KeyboardShortcuts } from "@/components/shortcuts/keyboard-shortcuts";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/context/auth";
import { useWorkspace } from "@/context/workspace";

/** Each page rises in softly when you open it. Only opacity with reduced motion. */
function usePageEnter(pathname: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.animate) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.animate(
      reduce
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translateY(8px)" },
            { opacity: 1, transform: "none" },
          ],
      { duration: reduce ? 150 : 320, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  }, [pathname]);
  return ref;
}

export function AppLayout() {
  const { status, logout } = useAuth();
  const location = useLocation();
  const { workspace } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pageRef = usePageEnter(location.pathname);

  if (status === "loading") {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <Spinner className="text-primary size-8" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    // After signing in, the user lands on the page they asked for (e.g. a lead opened from an email).
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  // Signed in, but no workspace was given to this user yet.
  if (!workspace) {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-semibold">You don’t have access to any workspace</h1>
        <Button variant="outline" onClick={() => void logout()}>
          <LogOut /> Log out
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-background flex h-dvh overflow-hidden">
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          {/* A new workspace opens the page fresh: no rows, filters or pages of the last one. */}
          <div key={workspace.slug} ref={pageRef} className="@container/main w-full p-4 md:p-6 lg:pr-16">
            <Outlet />
          </div>
        </main>
      </div>
      <KeyboardShortcuts />
      <WorkspaceSwitchOverlay />
      <LiveUpdates />
    </div>
  );
}
