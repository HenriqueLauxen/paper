import { ArrowLeft, GitBranch, Maximize2, Network } from "lucide-react";

import { SectionHeading } from "@/features/documents/components/view-primitives";
import { PaperFlowCanvas } from "@/features/flows/components/flow-viewer";
import type { OperationalFlow } from "@/features/operations/types";
import type { SidebarState } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";

export function OperationalFlowsList({ flows, onOpen }: { flows: OperationalFlow[]; onOpen: (flow: OperationalFlow) => void }) {
  return (
    <section className="border-t border-[#252525] pt-6">
      <SectionHeading eyebrow="Fluxos" title="Lista de fluxos" />
      <div className="mt-4 divide-y divide-[#252525] rounded-md border border-[#252525]">
        {flows.map((flow) => (
          <button className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111]" key={flow.id} onClick={() => onOpen(flow)} type="button">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><GitBranch className="size-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-white">{flow.title}</span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{flow.description}</span>
              <span className="mt-2 flex flex-wrap gap-1.5">{flow.tags.map((tag) => <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>{tag}</span>)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function OperationalFlowDetail({ flow, mode, onBack, onModeChange, sidebarState }: { flow: OperationalFlow; mode: "view" | "edit"; onBack: () => void; onModeChange: (mode: "view" | "edit") => void; sidebarState: SidebarState }) {
  if (mode === "edit") {
    return (
      <section
        className={cn(
          "fixed inset-y-0 right-0 z-25 bg-[#050505] transition-[left] duration-300 ease-out",
          sidebarState === "expanded" ? "left-56" : "left-12"
        )}
      >
        <PaperFlowCanvas className="h-screen w-full border-0" editable flowId={flow.id} initialTitle={flow.title} />
      </section>
    );
  }

  return (
    <section className="relative left-1/2 w-[calc(100vw-72px)] -translate-x-1/2 border-t border-[#252525] px-4 pt-4">
      <button className="mb-4 inline-flex h-7 items-center gap-2 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={onBack} type="button"><ArrowLeft className="size-3.5" />Voltar</button>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-semibold leading-tight text-white">{flow.title}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{flow.tags.map((tag) => <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>{tag}</span>)}</div>
        </div>
        <div className="flex gap-1.5">
          <button className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors hover:bg-[#1C1C1C]", mode === "view" ? "bg-[#1C1C1C] text-white" : "text-[#8A8A8A]")} onClick={() => onModeChange("view")} type="button"><Maximize2 className="size-3.5" />Visualizar</button>
          <button className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={() => onModeChange("edit")} type="button"><Network className="size-3.5" />Editar</button>
        </div>
      </div>
      <PaperFlowCanvas className="h-[calc(100vh-170px)] min-h-[620px]" editable={false} flowId={flow.id} initialTitle={flow.title} />
    </section>
  );
}
