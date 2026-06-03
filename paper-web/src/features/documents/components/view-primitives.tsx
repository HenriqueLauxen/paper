import { WifiOff } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[#666]">{eyebrow}</p>
      <h2 className="mt-1.5 text-[15px] font-medium text-white">{title}</h2>
    </div>
  );
}

export function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-[13px] text-[#8A8A8A]">{children}</p>;
}

export function SystemOfflineIndicator() {
  return (
    <div className="flex justify-start">
      <span
        aria-label="Sistema esta fora do Ar"
        className="group relative inline-flex size-7 items-center justify-center rounded-md text-red-300 transition-colors hover:text-red-200"
        role="status"
        title="Sistema esta fora do Ar"
      >
        <WifiOff className="size-4" />
        <span className="pointer-events-none absolute left-0 top-8 z-10 hidden whitespace-nowrap rounded-md border border-red-400/40 bg-[#141414] px-2 py-1 text-[12px] text-red-100 shadow-lg group-hover:block">
          Sistema esta fora do Ar
        </span>
      </span>
    </div>
  );
}

export function PdfPreviewThumb({ className }: { className?: string }) {
  return (
    <span className={cn("flex h-24 w-[68px] items-start justify-center rounded-md bg-white p-2 shadow-inner", className)}>
      <span className="h-full w-full rounded-[2px] border border-[#D8D8D8] bg-[linear-gradient(#F7F7F7,#FFFFFF)] px-1.5 py-2">
        <span className="mb-1 block h-1.5 w-8 rounded-full bg-[#D8D8D8]" />
        <span className="mb-1 block h-1 w-full rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-10/12 rounded-full bg-[#E5E5E5]" />
        <span className="mb-1 block h-1 w-11/12 rounded-full bg-[#E5E5E5]" />
        <span className="block h-1 w-7/12 rounded-full bg-[#E5E5E5]" />
      </span>
    </span>
  );
}
