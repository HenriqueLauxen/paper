import Image from "next/image";

import { SidebarToggle } from "@/components/layout/sidebar-toggle";
import { avatarUrl, type SidebarGroup, type View } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";

export function Sidebar({
  activeView,
  groups,
  onNavigate,
  onToggle,
}: {
  activeView: View;
  groups: SidebarGroup[];
  onNavigate: (view: View) => void;
  onToggle: () => void;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-60 border-r border-[#252525] bg-[#141414]">
      <div className="flex min-h-0 w-full flex-col">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Image alt="Paper" className="size-5 shrink-0" height={20} src="/logo.svg" width={20} />
            <span className="truncate text-sm font-semibold">Paper</span>
          </div>
          <SidebarToggle isExpanded onClick={onToggle} />
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {groups.map((group) => (
            <div className="mb-6" key={group.label}>
              <p className="mb-2 px-2 text-[11px] uppercase tracking-wide text-[#666]">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      className={cn(
                        "flex h-8 w-full items-center gap-2 rounded-[4px] px-2 text-left text-sm text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white",
                        isActiveView(activeView, item.view) && "bg-[#1C1C1C] text-white"
                      )}
                      key={item.label}
                      onClick={() => onNavigate(item.view)}
                      type="button"
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#252525] p-3">
          <div className="flex items-center gap-3">
            <span
              aria-label="Henrique"
              className="size-8 rounded-full bg-cover bg-center"
              role="img"
              style={{ backgroundImage: `url(${avatarUrl})` }}
            />
            <div className="min-w-0">
              <p className="truncate text-sm text-white">Henrique</p>
              <p className="truncate text-xs text-[#8A8A8A]">Desenvolvedor</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function isActiveView(current: View, target: View) {
  if (current.type === target.type && current.type === "home") return true;
  if (current.type === "category" && target.type === "category") return current.category === target.category;
  if (current.type === "operational" && target.type === "operational") return current.page === target.page;
  return false;
}
