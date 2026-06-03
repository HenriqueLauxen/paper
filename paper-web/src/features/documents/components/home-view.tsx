import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { categories, categoryDescriptions } from "@/constants/categories";
import { DocumentList } from "@/features/documents/components/document-list";
import { EmptyText, SectionHeading } from "@/features/documents/components/view-primitives";
import type { DocumentCategory, PaperDocument } from "@/features/documents/types/document.types";
import type { PaperFile } from "@/features/files/types/file.types";
import { formatDate } from "@/lib/utils/format-date";
import { formatFileSize } from "@/lib/utils/format-file-size";

export function HomeView({
  documents,
  files,
  isLoading,
  onCreate,
  onOpenCategory,
  onOpenDocument,
}: {
  documents: PaperDocument[];
  files: PaperFile[];
  isLoading: boolean;
  onCreate: (category: DocumentCategory) => void;
  onOpenCategory: (category: DocumentCategory) => void;
  onOpenDocument: (id: string) => void;
}) {
  const recentDocuments = documents.slice(0, 5);

  return (
    <>
      <section>
        <p className="text-[11px] text-[#666]">Base operacional</p>
        <h1 className="mt-2 text-[32px] font-semibold leading-none tracking-normal">Paper</h1>
        <p className="mt-3 max-w-xl text-[14px] leading-6 text-[#B7B7B7]">
          Centralize APIs, processos, runbooks, arquivos e fluxos criticos em uma base limpa para operacao.
        </p>
      </section>

      <section className="border-t border-[#252525] pt-6">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading eyebrow="Atalhos" title="Categorias principais" />
          <Button className="h-7 bg-[#6EA8FF] text-[#06111F] hover:bg-[#8CBCFF]" onClick={() => onCreate("API")}>
            <Plus className="size-3.5" />
            Novo documento
          </Button>
        </div>
        <div className="mt-4 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <button
              className="rounded-md border-t border-[#252525] px-2 py-3 text-left transition-colors hover:bg-[#111]"
              key={category}
              onClick={() => onOpenCategory(category)}
              type="button"
            >
              <span className="text-[13.5px] text-white">{category}</span>
              <span className="mt-1.5 block text-[12px] leading-5 text-[#8A8A8A]">{categoryDescriptions[category]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="border-t border-[#252525] pt-6">
        <SectionHeading eyebrow="Recentes" title="Documentos recentes" />
        <DocumentList documents={recentDocuments} isLoading={isLoading} onOpenDocument={onOpenDocument} />
      </section>

      <section className="border-t border-[#252525] pt-6">
        <SectionHeading eyebrow="Arquivos" title="Ultimos arquivos enviados" />
        <div className="mt-4 divide-y divide-[#252525]">
          {files.length === 0 ? <EmptyText>Nenhum arquivo enviado ainda.</EmptyText> : null}
          {files.slice(0, 5).map((file) => (
            <div className="grid gap-3 py-3 text-[13px] md:grid-cols-[1fr_110px_125px]" key={file.id}>
              <span className="text-white">{file.originalName}</span>
              <span className="text-[#8A8A8A]">{formatFileSize(file.size)}</span>
              <span className="text-[#8A8A8A]">{formatDate(file.createdAt)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
