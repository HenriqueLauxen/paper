"use client";

import { useState } from "react";
import { ArrowLeft, Download, Eye, GitBranch, Maximize2, Network, X } from "lucide-react";

import { fileUrl } from "@/features/files/api/files.api";
import type { PaperDocument } from "@/features/documents/types/document.types";
import { PdfPreviewThumb, SectionHeading } from "@/features/documents/components/view-primitives";
import { PaperFlowCanvas } from "@/features/flows/components/flow-viewer";
import { initialOperationalFlows } from "@/features/operations/data/flows";
import type { FileEntry, OperationalFlow } from "@/features/operations/types";
import type { OperationalPage } from "@/constants/navigation";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format-date";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function OperationalView({ documents, page }: { documents: PaperDocument[]; page: OperationalPage }) {
  const [activeFile, setActiveFile] = useState<FileEntry | null>(null);
  const [activeFlow, setActiveFlow] = useState<OperationalFlow | null>(null);
  const [flowMode, setFlowMode] = useState<"view" | "edit">("edit");
  const title = pageLabel(page);
  const fileEntries = documents.flatMap((document) =>
    (document.files ?? []).map((file) => ({
      author: document.author,
      documentTitle: document.title,
      file,
      updatedAt: document.updatedAt,
    }))
  );

  return (
    <>
      {!activeFlow ? (
        <section>
          <p className="text-[11px] text-[#666]">Operacional</p>
          <h1 className="mt-2 text-[26px] font-semibold tracking-normal">{title}</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-[#8A8A8A]">
            Esta area esta preparada no MVP. Os documentos funcionais ficam nas categorias de documentacao.
          </p>
        </section>
      ) : null}

      {page === "files" ? <OperationalFilesView entries={fileEntries} onPreview={setActiveFile} /> : null}

      {page === "flows" ? (
        activeFlow ? (
          <OperationalFlowDetail
            flow={activeFlow}
            mode={flowMode}
            onBack={() => setActiveFlow(null)}
            onModeChange={setFlowMode}
          />
        ) : (
          <OperationalFlowsList
            flows={initialOperationalFlows}
            onOpen={(flow) => {
              setActiveFlow(flow);
              setFlowMode("edit");
            }}
          />
        )
      ) : null}

      {activeFile ? <FullscreenFilePreview entry={activeFile} onClose={() => setActiveFile(null)} /> : null}
    </>
  );
}

function OperationalFlowsList({
  flows,
  onOpen,
}: {
  flows: OperationalFlow[];
  onOpen: (flow: OperationalFlow) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-6">
      <SectionHeading eyebrow="Fluxos" title="Lista de fluxos" />
      <div className="mt-4 divide-y divide-[#252525] rounded-md border border-[#252525]">
        {flows.map((flow) => (
          <button
            className="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-[#111]"
            key={flow.id}
            onClick={() => onOpen(flow)}
            type="button"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#1C1C1C] text-[#8A8A8A]">
              <GitBranch className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-white">{flow.title}</span>
              <span className="mt-1 line-clamp-2 block text-[12px] leading-5 text-[#8A8A8A]">{flow.description}</span>
              <span className="mt-2 flex flex-wrap gap-1.5">
                {flow.tags.map((tag) => (
                  <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>
                    {tag}
                  </span>
                ))}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function OperationalFlowDetail({
  flow,
  mode,
  onBack,
  onModeChange,
}: {
  flow: OperationalFlow;
  mode: "view" | "edit";
  onBack: () => void;
  onModeChange: (mode: "view" | "edit") => void;
}) {
  return (
    <section className="relative left-1/2 w-[calc(100vw-72px)] -translate-x-1/2 border-t border-[#252525] px-4 pt-4">
      <button
        className="mb-4 inline-flex h-7 items-center gap-2 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white"
        onClick={onBack}
        type="button"
      >
        <ArrowLeft className="size-3.5" />
        Voltar
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#666]">Paper n8n</p>
          <h2 className="mt-2 text-[24px] font-semibold leading-tight text-white">{flow.title}</h2>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-[#8A8A8A]">{flow.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {flow.tags.map((tag) => (
              <span className="rounded-md border border-[#252525] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors hover:bg-[#1C1C1C]",
              mode === "view" ? "bg-[#1C1C1C] text-white" : "text-[#8A8A8A]"
            )}
            onClick={() => onModeChange("view")}
            type="button"
          >
            <Maximize2 className="size-3.5" />
            Visualizar
          </button>
          <button
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors hover:bg-[#1C1C1C]",
              mode === "edit" ? "bg-[#1C1C1C] text-white" : "text-[#8A8A8A]"
            )}
            onClick={() => onModeChange("edit")}
            type="button"
          >
            <Network className="size-3.5" />
            Editar
          </button>
        </div>
      </div>

      <PaperFlowCanvas className="h-[calc(100vh-170px)] min-h-[620px]" editable={mode === "edit"} />
    </section>
  );
}

function OperationalFilesView({
  entries,
  onPreview,
}: {
  entries: FileEntry[];
  onPreview: (entry: FileEntry) => void;
}) {
  return (
    <section className="border-t border-[#252525] pt-6">
      <SectionHeading eyebrow="Arquivos" title="Lista de arquivos" />
      <div className="mt-4 divide-y divide-[#252525] rounded-md border border-[#252525]">
        {entries.length === 0 ? (
          <p className="px-3 py-3 text-[13px] text-[#8A8A8A]">Nenhum arquivo encontrado.</p>
        ) : null}
        {entries.map((entry) => (
          <div
            className="grid gap-3 px-3 py-3 md:grid-cols-[78px_1fr_auto]"
            key={`${entry.file.documentId}-${entry.file.id}`}
          >
            <PdfPreviewThumb />
            <div className="min-w-0 py-1">
              <p className="truncate text-[14px] font-medium text-white">{entry.file.originalName}</p>
              <p className="mt-1 text-[12px] text-[#8A8A8A]">
                {entry.author} - {formatDate(entry.file.createdAt)}
              </p>
              <p className="mt-1 truncate text-[12px] text-[#666]">
                {entry.documentTitle} - {formatFileSize(entry.file.size)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 md:justify-end">
              <a
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white"
                href={fileUrl(entry.file.id)}
              >
                <Download className="size-3.5" />
                Download
              </a>
              <button
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white"
                onClick={() => onPreview(entry)}
                type="button"
              >
                <Eye className="size-3.5" />
                Visualizar
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function FullscreenFilePreview({ entry, onClose }: { entry: FileEntry; onClose: () => void }) {
  const url = fileUrl(entry.file.id);
  const isPdf = entry.file.mimeType.includes("pdf");
  const isImage = entry.file.mimeType.startsWith("image/");

  return (
    <div className="fixed inset-0 z-[100] bg-[#0D0D0D] text-white">
      <div className="flex h-11 items-center justify-between border-b border-[#252525] px-4">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-white">{entry.file.originalName}</p>
          <p className="truncate text-[11px] text-[#777]">
            {entry.author} - {formatDate(entry.file.createdAt)}
          </p>
        </div>
        <button
          aria-label="Fechar visualizacao"
          className="grid size-8 place-items-center rounded-md text-[#8A8A8A] transition-colors hover:bg-[#1C1C1C] hover:text-white"
          onClick={onClose}
          type="button"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="grid h-[calc(100vh-44px)] lg:grid-cols-[260px_1fr]">
        <aside className="border-b border-[#252525] p-4 lg:border-b-0 lg:border-r">
          <PdfPreviewThumb className="h-44 w-32" />
          <div className="mt-4 space-y-3">
            <div>
              <p className="text-[11px] text-[#666]">Titulo</p>
              <p className="mt-1 text-[13px] text-white">{entry.file.originalName}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#666]">Autor</p>
              <p className="mt-1 text-[13px] text-white">{entry.author}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#666]">Datas</p>
              <p className="mt-1 text-[13px] text-white">{formatDate(entry.file.createdAt)}</p>
              <p className="mt-1 text-[12px] text-[#8A8A8A]">Documento atualizado em {formatDate(entry.updatedAt)}</p>
            </div>
          </div>
        </aside>

        <main className="min-h-0 overflow-hidden bg-[#101010] p-4">
          <div className="h-full overflow-hidden rounded-md border border-[#252525] bg-white">
            {isPdf || isImage ? (
              <iframe className="h-full w-full bg-white" src={url} title={entry.file.originalName} />
            ) : (
              <div className="flex h-full items-center justify-center bg-[#101010] p-6 text-center">
                <div>
                  <PdfPreviewThumb className="mx-auto h-52 w-40" />
                  <p className="mt-5 text-[14px] text-white">Preview embutido indisponivel para este tipo de arquivo.</p>
                  <a className="mt-3 inline-flex text-[13px] text-[#6EA8FF] hover:text-[#8CBCFF]" href={url}>
                    Baixar arquivo
                  </a>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function pageLabel(page: string) {
  const labels: Record<string, string> = {
    bpmn: "BPMN",
    files: "Arquivos",
    flows: "Fluxos",
    incidents: "Incidentes",
    search: "Busca",
    settings: "Configuracoes",
    users: "Usuarios",
  };

  return labels[page] ?? page;
}
