import { ChevronLeft, Menu } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SidebarToggle({
  isExpanded,
  onClick,
}: {
  isExpanded: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      aria-label={isExpanded ? "Recolher sidebar" : "Abrir sidebar"}
      className="border-[#252525] bg-[#141414] text-[#8A8A8A] hover:bg-[#1C1C1C] hover:text-white"
      size={isExpanded ? "icon-sm" : "icon"}
      variant={isExpanded ? "ghost" : "outline"}
      onClick={onClick}
    >
      {isExpanded ? <ChevronLeft className="size-4" /> : <Menu className="size-4" />}
    </Button>
  );
}
