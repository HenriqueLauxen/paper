import { ChevronRight } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  onClick?: () => void;
};

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="flex min-w-0 items-center gap-1 overflow-hidden text-[13px] text-[#8A8A8A]">
      {items.map((item, index) => (
        <span className="flex min-w-0 items-center gap-1" key={`${item.label}-${index}`}>
          {item.onClick ? (
            <button className="truncate transition-colors hover:text-white" onClick={item.onClick} type="button">
              {item.label}
            </button>
          ) : (
            <span className={index === items.length - 1 ? "truncate text-white" : "truncate"}>{item.label}</span>
          )}
          {index < items.length - 1 ? <ChevronRight className="size-3" /> : null}
        </span>
      ))}
    </nav>
  );
}
