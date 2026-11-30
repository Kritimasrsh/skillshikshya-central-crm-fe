import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/context/auth";
import { useBranchScope } from "@/context/branch-scope";

export function AppLayout() {
  const { status } = useAuth();
  const { branchId } = useBranchScope();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <Spinner className="text-primary size-8" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onMenuClick={() => setSidebarOpen(true)} />
        <main className="bg-background flex-1 overflow-y-auto">
          {/* A new branch opens the page fresh: no rows, filters or pages of the last one. */}
          <div key={branchId ?? "all"} className="@container/main w-full p-4 md:p-6 lg:pr-16">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
