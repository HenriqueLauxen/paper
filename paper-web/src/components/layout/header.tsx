import { Breadcrumb, type BreadcrumbItem } from "@/components/layout/breadcrumb";

export function Header({ breadcrumb }: { breadcrumb: BreadcrumbItem[] }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center bg-[#0D0D0D]/95 px-6 backdrop-blur">
      <Breadcrumb items={breadcrumb} />
    </header>
  );
}
