import type { ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { SidebarToggle } from "@/components/layout/sidebar-toggle";
import { sidebarGroups, type SidebarState, type View } from "@/constants/navigation";
import type { BreadcrumbItem } from "@/components/layout/breadcrumb";
import { cn } from "@/lib/utils/cn";

export function AppLayout({
  breadcrumb,
  children,
  onNavigate,
  onToggleSidebar,
  sidebarState,
  view,
}: {
  breadcrumb: BreadcrumbItem[];
  children: ReactNode;
  onNavigate: (view: View) => void;
  onToggleSidebar: () => void;
  sidebarState: SidebarState;
  view: View;
}) {
  const isSidebarExpanded = sidebarState === "expanded";

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {!isSidebarExpanded ? (
        <div className="fixed left-3 top-3 z-40">
          <SidebarToggle isExpanded={false} onClick={onToggleSidebar} />
        </div>
      ) : null}

      {isSidebarExpanded ? (
        <Sidebar activeView={view} groups={sidebarGroups} onNavigate={onNavigate} onToggle={onToggleSidebar} />
      ) : null}

      <div
        className={cn(
          "min-h-screen transition-[padding] duration-200",
          isSidebarExpanded ? "pl-60" : "pl-14"
        )}
      >
        <Header breadcrumb={breadcrumb} />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-10">{children}</main>
      </div>
    </div>
  );
}
