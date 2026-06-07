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
  isSystemOffline,
  onToggleSidebar,
  sidebarState,
  view,
}: {
  breadcrumb: BreadcrumbItem[];
  children: ReactNode;
  onNavigate: (view: View) => void;
  isSystemOffline: boolean;
  onToggleSidebar: () => void;
  sidebarState: SidebarState;
  view: View;
}) {
  const isSidebarExpanded = sidebarState === "expanded";

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      <div
        className={cn(
          "fixed left-2 top-1.5 z-40 transition-[opacity,transform] duration-200 ease-out",
          isSidebarExpanded
            ? "pointer-events-none -translate-x-1 opacity-0 duration-100"
            : "translate-x-0 opacity-100 delay-200"
        )}
      >
        <SidebarToggle isExpanded={false} onClick={onToggleSidebar} />
      </div>

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-56 overflow-hidden transition-[width] duration-300 ease-out",
          isSidebarExpanded ? "w-56" : "w-0"
        )}
      >
        <div
          className={cn(
            "h-full w-56 transition-transform duration-300 ease-out",
            isSidebarExpanded ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <Sidebar
            activeView={view}
            groups={sidebarGroups}
            isSystemOffline={isSystemOffline}
            onNavigate={onNavigate}
            onToggle={onToggleSidebar}
          />
        </div>
      </div>

      <div
        className={cn(
          "min-h-screen transition-[padding] duration-300 ease-out",
          isSidebarExpanded ? "pl-56 md:pr-56" : "px-12"
        )}
      >
        <Header breadcrumb={breadcrumb} groups={sidebarGroups} onNavigate={onNavigate} />
        <main className="mx-auto flex w-full max-w-[900px] flex-col gap-8 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
