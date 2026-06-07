import { ArrowLeft, File, GitBranch, Maximize2, Network, Paperclip, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/features/documents/components/view-primitives";
import { PaperFlowCanvas, type FlowSnapshot } from "@/features/flows/components/flow-viewer";
import type { Workflow, WorkflowFile } from "@/features/workflows/types";
import type { SidebarState } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function OperationalFlowsList({
  error,
  flows,
  isLoading,
  onCreate,
  onOpen,
}: {
  error: string;
  flows: Workflow[];
  isLoading: boolean;
  onCreate: () => void;
  onOpen: (flow: Workflow) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Workflows" title="Lista de workflows" />
        <Button onClick={onCreate} size="sm" variant="create"><Plus className="size-3.5" /> Novo workflow</Button>
      </div>
      {error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{error}</p> : null}
      {isLoading ? <p className="mt-4 text-[13px] text-[#8A8A8A]">Carregando workflows...</p> : null}
      {!isLoading && flows.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-[#333] px-4 py-8 text-center text-[13px] text-[#8A8A8A]">Nenhum workflow criado ainda.</p> : null}
      <div className="mt-4 divide-y divide-[#252525] rounded-md border border-[#252525]">
        {flows.map((flow) => (
          <button className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111]" key={flow.id} onClick={() => onOpen(flow)} type="button">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]"><GitBranch className="size-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-white">{flow.title}</span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{flow.description || "Workflow operacional."}</span>
              <span className="mt-2 flex flex-wrap gap-1.5">{flow.tags.map((tag) => <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>{tag}</span>)}</span>
            </span>
            <span className="text-[11px] text-[#666]">{flow.status === "published" ? "Publicado" : "Rascunho"}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function OperationalFlowDetail({
  files,
  flow,
  mode,
  onBack,
  onDraftChange,
  onModeChange,
  onPublish,
  onUploadFiles,
  sidebarState,
}: {
  files: WorkflowFile[];
  flow: Workflow;
  mode: "view" | "edit";
  onBack: () => void;
  onDraftChange: (snapshot: FlowSnapshot) => void;
  onModeChange: (mode: "view" | "edit") => void;
  onPublish: (snapshot: FlowSnapshot) => void;
  onUploadFiles: (files: FileList) => void;
  sidebarState: SidebarState;
}) {
  if (mode === "edit") {
    return (
      <section
        className={cn(
          "fixed inset-y-0 right-0 z-25 bg-[#050505] transition-[left] duration-300 ease-out",
          sidebarState === "expanded" ? "left-56" : "left-12"
        )}
      >
        <PaperFlowCanvas
          className="h-screen w-full border-0"
          editable
          flowId={flow.id}
          initialSnapshot={flow.snapshot}
          initialTitle={flow.title}
          onDraftChange={onDraftChange}
          onPublish={onPublish}
        />
      </section>
    );
  }

  return (
    <section className="relative left-1/2 w-[calc(100vw-72px)] -translate-x-1/2 border-t border-[#252525] px-4 pt-4">
      <button className="mb-4 inline-flex h-7 items-center gap-2 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={onBack} type="button"><ArrowLeft className="size-3.5" />Voltar</button>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-semibold leading-tight text-white">{flow.title}</h2>
          <p className="mt-2 max-w-2xl text-[13px] text-[#8A8A8A]">{flow.description || "Workflow operacional."}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{flow.tags.map((tag) => <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>{tag}</span>)}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <UploadButton onFiles={onUploadFiles} />
          <button className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors hover:bg-[#1C1C1C]", mode === "view" ? "bg-[#1C1C1C] text-white" : "text-[#8A8A8A]")} onClick={() => onModeChange("view")} type="button"><Maximize2 className="size-3.5" />Visualizar</button>
          <button className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white" onClick={() => onModeChange("edit")} type="button"><Network className="size-3.5" />Editar</button>
        </div>
      </div>
      {files.length > 0 ? <WorkflowFiles files={files} /> : null}
      <PaperFlowCanvas className="h-[calc(100vh-210px)] min-h-[580px]" editable={false} flowId={flow.id} initialSnapshot={flow.snapshot} initialTitle={flow.title} />
    </section>
  );
}

function UploadButton({ onFiles }: { onFiles: (files: FileList) => void }) {
  return (
    <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white">
      <Paperclip className="size-3.5" />
      Anexar
      <input className="sr-only" multiple onChange={(event) => event.target.files && onFiles(event.target.files)} type="file" />
    </label>
  );
}

function WorkflowFiles({ files }: { files: WorkflowFile[] }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {files.map((file) => (
        <span className="inline-flex h-8 max-w-[260px] items-center gap-2 rounded-md border border-[#252525] px-2.5 text-[12px] text-[#B7B7B7]" key={file.id}>
          <File className="size-3.5 shrink-0 text-[#777]" />
          <span className="truncate">{file.originalName}</span>
          <span className="shrink-0 text-[11px] text-[#666]">{formatFileSize(file.sizeBytes)}</span>
        </span>
      ))}
    </div>
  );
}
