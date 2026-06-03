import Image from "next/image";
import { ChevronsLeft } from "lucide-react";

export function SidebarToggle({
  isExpanded,
  onClick,
}: {
  isExpanded: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={isExpanded ? "Recolher sidebar" : "Abrir sidebar"}
      className="grid size-7 place-items-center rounded-md text-[#777] transition-colors hover:bg-[#242424] hover:text-white"
      onClick={onClick}
      type="button"
    >
      {isExpanded ? (
        <ChevronsLeft className="size-4" />
      ) : (
        <Image alt="Paper" className="size-4" height={16} src="/logo.svg" width={16} />
      )}
    </button>
  );
}
