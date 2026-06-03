import { Breadcrumb, type BreadcrumbItem } from "@/components/layout/breadcrumb";
import { CommandSearch } from "@/components/layout/command-search";
import type { SidebarGroup, View } from "@/constants/navigation";

export function Header({
  breadcrumb,
  groups,
  onNavigate,
}: {
  breadcrumb: BreadcrumbItem[];
  groups: SidebarGroup[];
  onNavigate: (view: View) => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-10 items-center gap-3 bg-[#0D0D0D]/95 px-3 backdrop-blur">
      <Breadcrumb items={breadcrumb} />
      <CommandSearch groups={groups} onNavigate={onNavigate} />
    </header>
  );
}
